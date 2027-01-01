import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { csrfHeaders } from "../api/csrf";
import { useSession } from "../session/context";

export default function CreateRecordForm({ record, path, listPath, listLabel, readForm, children }) {
  const { expireSession } = useSession();
  const navigate = useNavigate();
  const request = useRef(null);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [uncertain, setUncertain] = useState(false);

  useEffect(() => () => request.current?.abort(), []);

  async function save(event) {
    event.preventDefault();
    if (request.current || uncertain) return;
    const form = event.currentTarget;
    const result = readForm(new FormData(form));
    setErrors(result.errors);
    setMessage("");
    const firstInvalid = Object.keys(result.errors)[0];
    if (firstInvalid) {
      form.elements.namedItem(firstInvalid)?.focus();
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    request.current = controller;
    setBusy(true);
    let sent = false;
    try {
      const headers = await csrfHeaders(signal);
      if (signal.aborted) return;
      sent = true;
      const { data, status } = await api.post(path, result.payload, { headers, signal });
      if (signal.aborted) return;
      if (status !== 201 || !Number.isSafeInteger(data?.id) || data.id <= 0) {
        throw new Error("Unexpected create response");
      }
      navigate(listPath, { replace: true, state: { createdId: data.id } });
    } catch (error) {
      if (signal.aborted) return;
      const status = error.response?.status;
      if (status === 401) expireSession();
      else if (status === 403) setMessage("The save was refused. Check that you are signed in as an admin and try again.");
      else if (!sent) setMessage("Could not start the save. Check the connection and try again.");
      else if (status === 400) setMessage(`The server rejected this ${record}. Check the fields and try again.`);
      else {
        setUncertain(true);
        setMessage(`Could not confirm whether the ${record} was saved. Check the refreshed list before trying again.`);
      }
    } finally {
      request.current = null;
      if (!signal.aborted) setBusy(false);
    }
  }

  function clearFieldError(event) {
    const { name } = event.target;
    if (!errors[name]) return;
    setErrors((previous) => {
      const next = { ...previous };
      delete next[name];
      return next;
    });
  }

  return (
    <section className="mx-auto max-w-xl space-y-4">
      <Link to={listPath} className="pos-link">Back to {listLabel}</Link>
      <h1 className="pos-title">Add {record}</h1>
      <form className="pos-surface space-y-4 p-4 sm:p-6" onSubmit={save} onChange={clearFieldError} noValidate>
        <fieldset className="space-y-4" disabled={busy || uncertain}>
          <legend className="sr-only">{record} details</legend>
          {children(errors)}
          <button type="submit" className="pos-button">Save {record}</button>
        </fieldset>
        <div role="status">{busy && <p className="pos-feedback pos-loading">Saving {record}…</p>}</div>
        <div role="alert">{message && <p className="pos-feedback pos-error">{message}</p>}</div>
        {uncertain && <Link to={listPath} className="pos-button pos-button-secondary">Check {listLabel}</Link>}
      </form>
    </section>
  );
}
