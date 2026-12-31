import { useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import { csrfHeaders } from "../api/csrf";
import { useApiResource } from "../api/useApiResource";
import ResourceFeedback from "../payments/ResourceFeedback";
import { useSession } from "../session/context";

const path = "/api/v1/admin/credit-settings";

export default function CreditSettings() {
  const resource = useApiResource(path);
  return (
    <section className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Credit settings</h1>
      <p>Changes apply to future credit sales only.</p>
      {resource.status === "ready" ? (
        <RateForm savedRate={resource.data.dailyInterestRate} />
      ) : <ResourceFeedback resource={resource} label="Credit settings" />}
    </section>
  );
}

function RateForm({ savedRate }) {
  const { expireSession, recheckSession } = useSession();
  const [current, setCurrent] = useState(savedRate);
  const [rate, setRate] = useState(savedRate ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const request = useRef(null);
  const normalized = rate.trim();
  const valid = /^\d{1,3}(?:\.\d{1,4})?$/.test(normalized) && Number(normalized) <= 100;

  useEffect(() => () => request.current?.abort(), []);

  async function save(event) {
    event.preventDefault();
    if (!valid || request.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    setBusy(true);
    setMessage(null);
    try {
      const headers = await csrfHeaders(signal);
      const { status } = await api.put(path, { dailyInterestRate: normalized }, { headers, signal });
      if (signal.aborted) return;
      if (status !== 204) throw new Error("Unexpected settings response");
      setCurrent(normalized);
      setMessage({ text: "Daily interest rate saved." });
    } catch (error) {
      if (signal.aborted) return;
      const status = error.response?.status;
      if (status === 401) expireSession();
      else if (status === 403) void recheckSession();
      else setMessage({ error: true, text: status === 400
        ? "The rate was rejected. Enter a percentage from 0 to 100 with up to four decimal places."
        : "Could not confirm the update. Reload Credit settings to check the saved rate." });
    } finally {
      request.current = null;
      if (!signal.aborted) setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-3 rounded bg-white p-4">
      <p>Current rate: {current === null ? "Not configured" : `${current}% per day`}</p>
      <label className="block">
        Daily interest rate (%)
        <input inputMode="decimal" required value={rate} disabled={busy} onChange={(event) => setRate(event.target.value)}
          className="mt-1 block w-full rounded border p-2" />
      </label>
      {normalized && !valid && <p>Enter a percentage from 0 to 100 with up to four decimal places.</p>}
      {message && <p role={message.error ? "alert" : "status"}>{message.text}</p>}
      <button type="submit" disabled={busy || !valid} className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-50">
        {busy ? "Saving…" : "Save daily interest rate"}
      </button>
    </form>
  );
}
