import { useEffect, useRef, useState } from "react";
import { CircleAlert } from "lucide-react";
import { api } from "../api/client";
import { csrfHeaders } from "../api/csrf";
import { useApiResource } from "../api/useApiResource";
import ResourceFeedback from "../payments/ResourceFeedback";
import { useSession } from "../session/context";
import { formatInterestRate } from "../utils/formatInterestRate";

const path = "/api/v1/admin/credit-settings";
const rateError = "Enter a percentage from 0 to 100 with up to four decimal places.";

export default function CreditSettings() {
  const resource = useApiResource(path);
  return (
    <section className="pos-workspace mx-auto max-w-2xl space-y-5 rounded-xl p-4 sm:p-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Credit settings</h1>
        <p className="pos-muted">Changes apply to future credit sales only.</p>
      </div>
      {resource.status === "ready" ? (
        <RateForm savedRate={resource.data.dailyInterestRate} />
      ) : (
        <div className="pos-surface space-y-3 p-4 sm:p-6">
          <ResourceFeedback resource={resource} label="Credit settings" />
        </div>
      )}
    </section>
  );
}

function RateForm({ savedRate }) {
  const { expireSession, recheckSession } = useSession();
  const [current, setCurrent] = useState(savedRate);
  const [rate, setRate] = useState(String(savedRate ?? ""));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const request = useRef(null);
  const normalized = rate.trim();
  const valid = /^\d{1,3}(?:\.\d{1,4})?$/.test(normalized) && Number(normalized) <= 100;
  const showRateError = Boolean(normalized) && !valid;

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
    <form onSubmit={save} className="pos-surface p-4 sm:p-6">
      <dl className="mb-5 border-b border-(--pos-border) pb-4">
        <dt className="pos-muted text-sm">Current rate</dt>
        <dd className="pos-numeric text-xl font-semibold">{current === null ? "Not configured" : `${formatInterestRate(current)} per day`}</dd>
      </dl>
      <label htmlFor="daily-interest-rate" className="pos-label">Daily interest rate (%)</label>
      <input
        id="daily-interest-rate"
        className="pos-input pos-numeric mt-1"
        inputMode="decimal"
        required
        value={rate}
        disabled={busy}
        aria-invalid={showRateError || undefined}
        aria-describedby="daily-interest-rate-guidance"
        onChange={(event) => setRate(event.target.value)}
      />
      <p id="daily-interest-rate-guidance" className={`pos-feedback mt-2 flex items-start gap-2 ${showRateError ? "pos-error" : "pos-muted"}`}>
        <CircleAlert aria-hidden="true" size={16} className={`mt-0.5 shrink-0 ${showRateError ? "" : "invisible"}`} />
        {rateError}
      </p>
      <p className="sr-only" role="status">{showRateError ? `Invalid rate. ${rateError}` : ""}</p>
      <button type="submit" disabled={busy || !valid} className="pos-button mt-3 w-full sm:w-auto">
        Save daily interest rate
      </button>
      <div role="status">
        {busy && <p className="pos-feedback pos-loading mt-3">Saving…</p>}
        {message && !message.error && <p className="pos-feedback pos-success mt-3">{message.text}</p>}
      </div>
      <div role="alert">
        {message?.error && <p className="pos-feedback pos-error mt-3">{message.text}</p>}
      </div>
    </form>
  );
}
