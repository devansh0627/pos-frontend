import { useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import { csrfHeaders } from "../api/csrf";
import ListFeedback from "../component/ListFeedback";
import { useSession } from "../session/context";

const customersPath = "/api/v1/checkout/customers";
const loading = { status: "loading", items: [] };

export default function CustomerLookup({ onCustomerChange }) {
  const { expireSession } = useSession();
  const [input, setInput] = useState("");
  const [search, setSearch] = useState(loading);
  const [attempt, setAttempt] = useState(0);
  const [selected, setSelected] = useState(null);
  const searchRequest = useRef(null);
  const query = input.trim();
  const canSearch = query.length >= 2 && query.length <= 100;

  useEffect(() => {
    if (!canSearch) return;
    const controller = new AbortController();
    searchRequest.current = controller;
    const delay = setTimeout(async () => {
      try {
        const { data } = await api.get(customersPath, {
          params: { q: query },
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setSearch({ status: "ready", items: data.slice(0, 20) });
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        const status = error.response?.status;
        if (status === 401) {
          expireSession();
          return;
        }
        setSearch({ status: status === 403 ? "forbidden" : "unavailable", items: [] });
      }
    }, 200);
    return () => {
      clearTimeout(delay);
      controller.abort();
    };
  }, [attempt, canSearch, expireSession, query]);

  function changeQuery(event) {
    const next = event.target.value;
    if (next.trim() !== query) {
      searchRequest.current?.abort();
      setSearch(loading);
    }
    setInput(next);
  }

  function retry() {
    setSearch(loading);
    setAttempt((previous) => previous + 1);
  }

  return (
    <section className="pos-surface p-4 sm:p-5" aria-labelledby="checkout-customer-heading">
      <h2 id="checkout-customer-heading" className="mb-3 text-lg font-semibold">Customer lookup</h2>
      <label className="pos-label">
        Search by customer name
        <input
          type="search"
          value={input}
          onChange={changeQuery}
          className="pos-input mt-1 font-normal"
        />
      </label>
      <div className="mt-2">
        {!canSearch && <p className="pos-muted text-sm">Enter 2 to 100 characters to search.</p>}
        {canSearch && <ListFeedback result={{ ...search, retry }} label="customers" />}
        {canSearch && search.items.length > 0 && (
          <ul aria-label="Customer search results" className="pos-surface pos-rows mt-2">
            {search.items.map((customer) => (
              <li key={customer.id}>
                <button
                  type="button"
                  aria-pressed={selected?.id === customer.id}
                  onClick={() => {
                    if (selected?.id !== customer.id) {
                      onCustomerChange(null);
                      setSelected(customer);
                    }
                  }}
                  className="pos-button pos-button-secondary w-full justify-start border-transparent text-left aria-pressed:bg-(--pos-teal-soft)"
                >
                  {customer.name} (#{customer.id})
                  {customer.phoneLastFour && ` · Phone ends in ${customer.phoneLastFour}`}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {selected && <SelectedCustomer key={selected.id} selection={selected} onCustomerChange={onCustomerChange} />}
    </section>
  );
}

function SelectedCustomer({ selection, onCustomerChange }) {
  const { expireSession } = useSession();
  const [details, setDetails] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [phone, setPhone] = useState("");
  const [notice, setNotice] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [needsReload, setNeedsReload] = useState(false);
  const saveRequest = useRef(null);
  const [saving, setSaving] = useState(false);
  const path = `${customersPath}/${selection.id}`;

  useEffect(() => {
    const controller = new AbortController();
    api.get(path, { signal: controller.signal })
      .then(({ data }) => {
        if (controller.signal.aborted) return;
        setDetails({ status: "ready", customer: data });
        onCustomerChange(data);
        setNeedsReload(false);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const status = error.response?.status;
        if (status === 401) {
          expireSession();
          return;
        }
        setDetails({ status: "failed", error: status });
      });
    return () => controller.abort();
  }, [attempt, expireSession, onCustomerChange, path]);

  useEffect(() => () => saveRequest.current?.abort(), []);

  function reload() {
    onCustomerChange(null);
    setErrorMessage("");
    setDetails({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }

  async function savePhone(event) {
    event.preventDefault();
    if (saveRequest.current || needsReload || details.status !== "ready" || details.customer.phone !== null) return;

    const controller = new AbortController();
    saveRequest.current = controller;
    const { signal } = controller;
    setSaving(true);
    setErrorMessage("");
    setNotice("");
    try {
      const headers = await csrfHeaders(signal);
      await api.put(`${path}/phone`, { phone: phone.trim() }, { headers, signal });
      if (signal.aborted) return;
      setPhone("");
      setNotice("Phone saved.");
      reload();
    } catch (error) {
      if (signal.aborted) return;
      const status = error.response?.status;
      if (status === 401) {
        expireSession();
      } else if (status === 409) {
        setPhone("");
        setNotice("A phone number is already on record. Your entry was not saved.");
        reload();
      } else if (status === 403) {
        // CSRF rejection can precede authentication when the session has expired.
        const session = await api.get("/api/v1/auth/me", { signal }).catch((failure) => failure.response);
        if (signal.aborted) return;
        if (session?.status === 401) {
          expireSession();
        } else {
          setErrorMessage("Phone save was denied. Try again to refresh the security token.");
        }
      } else if (status === 400 || status === 422) {
        setErrorMessage("Enter a valid phone number (7 to 15 digits, optionally starting with +).");
      } else if (status === 404) {
        reload();
      } else {
        setNeedsReload(true);
        setErrorMessage("Could not confirm the phone save. Reload the customer phone before retrying.");
      }
    } finally {
      saveRequest.current = null;
      if (!signal.aborted) setSaving(false);
    }
  }

  return (
    <div className="pos-surface mt-4 p-3">
      <h3 className="font-semibold">Selected: {selection.name} (#{selection.id})</h3>
      {notice && <p role="status" className="pos-feedback pos-success mt-2">{notice}</p>}
      {details.status === "loading" && <p role="status" className="pos-feedback pos-loading">Loading customer phone…</p>}
      {details.status === "failed" && (
        <div>
          <p role="alert" className="pos-feedback pos-error">
            {details.error === 403 ? "You do not have access to this customer."
              : details.error === 404 ? "This customer was not found. Select another result."
                : "Could not load the customer phone."}
          </p>
          {details.error !== 403 && details.error !== 404 && (
            <button type="button" onClick={reload} className="pos-link mt-2">Try again</button>
          )}
        </div>
      )}
      {details.status === "ready" && (
        details.customer.phone !== null ? <p className="mt-2">Phone: <span>{details.customer.phone}</span></p> : (
          <form onSubmit={savePhone} className="mt-2 space-y-2">
            <label className="pos-label">
              Customer phone
              <input
                type="tel"
                autoComplete="off"
                required
                maxLength={40}
                disabled={saving}
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="pos-input mt-1 max-w-sm font-normal"
              />
            </label>
            {errorMessage && <p role="alert" className="pos-feedback pos-error">{errorMessage}</p>}
            <button
              type="submit"
              disabled={saving || needsReload || !phone.trim()}
              className="pos-button"
            >
              {saving ? "Saving phone…" : "Save phone"}
            </button>
            {needsReload && (
              <button type="button" onClick={reload} className="pos-link ml-3">
                Reload customer phone
              </button>
            )}
          </form>
        )
      )}
    </div>
  );
}
