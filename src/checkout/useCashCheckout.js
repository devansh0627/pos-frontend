import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { csrfHeaders } from "../api/csrf";
import { useSession } from "../session/context";

const salesPath = "/api/v1/checkout/sales";
const creditRejections = {
  CREDIT_CASHIER_ONLY: "Only cashiers can create credit sales.",
  CREDIT_MEMBERS_ONLY: "Credit is only available for members. Select an eligible customer or use cash.",
  CREDIT_REQUIRES_BALANCE: "A credit sale must have a positive balance.",
  CREDIT_RATE_NOT_CONFIGURED: "An admin must set the daily interest rate before credit sales can be recorded.",
};

export function useCashCheckout(staffId, refreshCatalog) {
  const storageKey = `pos:cash-checkout:${staffId}`;
  const { expireSession, recheckSession } = useSession();
  const navigate = useNavigate();
  const submitting = useRef(null);
  useEffect(() => () => submitting.current?.abort(), []);
  const [pending, setPending] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey));
    } catch {
      return null;
    }
  });
  const [busy, setBusy] = useState(false);
  const [revisedSale, setRevisedSale] = useState(null);
  const [error, setError] = useState("");

  function resetQuote() {
    setRevisedSale(null);
    setError("");
  }

  function resolveAttempt() {
    sessionStorage.removeItem(storageKey);
    setPending(null);
  }

  async function confirm(payload) {
    if (submitting.current || (!payload && !pending)) return;
    if (pending && pending.payload.expectedStaffId !== staffId) {
      setError("This saved attempt cannot be verified for this staff account. Ask an admin to check View Orders before starting a replacement.");
      return;
    }
    const controller = new AbortController();
    submitting.current = controller;
    const { signal } = controller;
    setBusy(true);
    setError("");
    let attempt;
    let writing = false;
    try {
      // Persist before sending anything; if storage fails, do not risk an unrecoverable write.
      attempt = pending ?? {
        key: crypto.randomUUID(),
        payload: { ...payload, expectedStaffId: staffId },
      };
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(attempt));
      } catch {
        setError("Could not keep a retry record. No new sale was sent.");
        return;
      }
      setPending(attempt);
      const headers = await csrfHeaders(signal);
      writing = true;
      const { data, status } = await api.post(salesPath, attempt.payload, {
        headers: { ...headers, "Idempotency-Key": attempt.key },
        signal,
      });
      if (signal.aborted) return;
      if ((status !== 200 && status !== 201) || !Number.isSafeInteger(data?.id) || data.id <= 0) {
        setError("The receipt could not be confirmed. Retry this same sale.");
        return;
      }
      resolveAttempt();
      navigate(`/orders/receipt/${data.id}`, { replace: true });
    } catch (failure) {
      if (signal.aborted) return;
      const response = failure.response;
      const status = response?.status;
      if (status === 401) {
        expireSession();
      } else if (status === 403) {
        const session = await api.get("/api/v1/auth/me", { signal }).catch((failure) => failure.response);
        if (signal.aborted) return;
        if (session?.status === 401) expireSession();
        else setError("Checkout was denied. Retry this same sale to obtain a fresh security token.");
      } else if (writing && status === 409) {
        const { code, currentTotal, productId } = response.data ?? {};
        if (code === "TOTAL_CHANGED" && typeof currentTotal === "string" && /^\d{1,17}\.\d{2}$/.test(currentTotal)) {
          resolveAttempt();
          setRevisedSale({ ...attempt.payload, expectedTotal: currentTotal });
          setError("The total changed. Confirm the updated amount before recording the sale.");
        } else if (code === "INSUFFICIENT_STOCK" || code === "PRODUCT_UNAVAILABLE") {
          resolveAttempt();
          setRevisedSale(null);
          setError(code === "INSUFFICIENT_STOCK"
            ? `Not enough stock for product #${productId}. Update the cart before confirming again.`
            : `Product #${productId} is unavailable. Remove it before confirming again.`);
          refreshCatalog();
        } else if (Object.hasOwn(creditRejections, code)) {
          resolveAttempt();
          setRevisedSale(null);
          setError(creditRejections[code]);
        } else if (code === "STAFF_SESSION_CHANGED") {
          setError("The staff session changed. This attempt remains with the original cashier.");
          void recheckSession();
        } else if (code === "CHECKOUT_KEY_REUSED") {
          setError("This retry reference is already tied to a different sale. Check View Orders with an admin before proceeding.");
        } else {
          setError("The sale could not be confirmed. Retry this same sale.");
        }
      } else {
        setError("Could not confirm whether the sale was saved. Retry this same sale; do not start a new sale for this payment.");
      }
    } finally {
      submitting.current = null;
      if (!signal.aborted) setBusy(false);
    }
  }

  return { busy, pending, revisedSale, error, resetQuote, confirm };
}
