import { useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import { csrfHeaders } from "../api/csrf";
import { useSession } from "../session/context";

const resolvedConflicts = {
  PAYMENT_PENDING: "Another payment is already pending approval.",
  ORDER_ALREADY_PAID: "This order has already been paid.",
  PAYMENT_EXCEEDS_BALANCE: "The amount exceeds the current balance. Check the refreshed balance before submitting again.",
  PAYMENT_ALREADY_REVIEWED: "This payment already has a different review decision.",
};

export function usePaymentWrite(scope, kind, onResolved) {
  const { staff, expireSession, recheckSession } = useSession();
  const storageKey = `pos:credit-${kind}:${staff.id}:${scope}`;
  const request = useRef(null);
  const [pending, setPending] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey));
    } catch {
      return null;
    }
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => () => request.current?.abort(), []);

  async function submit(targetId, details) {
    if (request.current || (!pending && !details)) return;
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setBusy(true);
    setMessage(null);

    function finish(nextMessage) {
      try {
        sessionStorage.removeItem(storageKey);
      } catch {
        setMessage({ error: true, text: "The server responded, but the retry record could not be cleared. Check the latest status before retrying." });
        onResolved();
        return;
      }
      setPending(null);
      setMessage(nextMessage);
      onResolved();
    }

    let sent = false;
    try {
      const attempt = pending ?? {
        targetId,
        body: { expectedStaffId: staff.id, ...details },
        ...(kind === "collection" ? { key: crypto.randomUUID() } : {}),
      };
      if (attempt.body?.expectedStaffId !== staff.id) {
        setMessage({ error: true, text: "This attempt belongs to a different staff account." });
        return;
      }
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(attempt));
      } catch {
        setMessage({ error: true, text: "Could not retain a retry record. Nothing was sent." });
        return;
      }
      setPending(attempt);
      const headers = await csrfHeaders(signal);
      const collection = kind === "collection";
      const path = collection
        ? `/api/v1/checkout/sales/${attempt.targetId}/payments`
        : `/api/v1/admin/payments/${attempt.targetId}/decision`;
      sent = true;
      const { data, status } = await api.request({
        url: path,
        method: collection ? "post" : "put",
        data: attempt.body,
        headers: collection ? { ...headers, "Idempotency-Key": attempt.key } : headers,
        signal,
      });
      if (signal.aborted) return;
      const valid = collection
        ? (status === 200 || status === 201) && data?.orderId === attempt.targetId && ["PENDING", "APPROVED", "REJECTED"].includes(data.status)
        : status === 200 && data?.id === attempt.targetId && data.status === attempt.body.decision;
      if (!valid) throw new Error("Unexpected payment response");

      const description = { PENDING: "Payment submitted. Pending approval.", APPROVED: "Payment approved.", REJECTED: "Payment rejected." };
      finish({ text: description[data.status], payment: data });
    } catch (error) {
      if (signal.aborted) return;
      const { status, data } = error.response ?? {};
      const code = data?.code;
      if (status === 401) {
        expireSession();
      } else if (status === 403) {
        const session = await api.get("/api/v1/auth/me", { signal }).catch((failure) => failure.response);
        if (signal.aborted) return;
        if (session?.status === 401) expireSession();
        else setMessage({ error: true, text: "The request was denied. Retry the same attempt to refresh the security token." });
      } else if (sent && status === 409 && code === "STAFF_SESSION_CHANGED") {
        void recheckSession();
      } else if (sent && status === 409 && Object.hasOwn(resolvedConflicts, code)) {
        finish({ error: true, text: resolvedConflicts[code] });
      } else if (sent && status === 409 && code === "PAYMENT_KEY_REUSED") {
        setMessage({ error: true, text: "The retry key belongs to a different payment. Check the order with an admin." });
      } else {
        setMessage({ error: true, text: "Could not confirm the outcome. Retry the same attempt; do not submit a replacement." });
      }
    } finally {
      request.current = null;
      if (!signal.aborted) setBusy(false);
    }
  }

  return { busy, pending, message, submit };
}
