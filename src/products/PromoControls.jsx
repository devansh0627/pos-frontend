import { useEffect, useRef, useState } from "react";
import { api } from "../api/client";
import { csrfHeaders } from "../api/csrf";
import { validPromoQuantity } from "../checkout/money";
import { useSession } from "../session/context";

export default function PromoControls({ product }) {
  const { expireSession } = useSession();
  const [saved, setSaved] = useState({
    enabled: product.promoEnabled === true,
    buyQuantity: product.promoBuyQuantity,
    freeQuantity: product.promoFreeQuantity,
  });
  const [buy, setBuy] = useState(String(saved.buyQuantity ?? ""));
  const [free, setFree] = useState(String(saved.freeQuantity ?? ""));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const request = useRef(null);
  const configured = validPromoQuantity(saved.buyQuantity) && validPromoQuantity(saved.freeQuantity);

  useEffect(() => () => request.current?.abort(), []);

  async function update(payload) {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setBusy(true);
    setMessage(null);
    try {
      const headers = await csrfHeaders(signal);
      const { status } = await api.put(`/api/v1/products/${product.id}/promo`, payload, { headers, signal });
      if (signal.aborted) return;
      if (status !== 204) throw new Error("Unexpected promo update response");
      setSaved((previous) => ({ ...previous, ...payload }));
      setMessage({ text: "Offer settings saved." });
    } catch (error) {
      if (signal.aborted) return;
      const status = error.response?.status;
      if (status === 401) {
        expireSession();
        return;
      }
      if (status === 403) {
        const session = await api.get("/api/v1/auth/me", { signal }).catch((failure) => failure.response);
        if (signal.aborted) return;
        if (session?.status === 401) {
          expireSession();
          return;
        }
      }
      let text = "Could not confirm the update. Reload Products to check the saved offer.";
      if (status === 400) text = "The offer was rejected. Enter valid whole-number quantities.";
      if (status === 404) text = "This product is no longer available.";
      if (status === 403) text = "The update was denied. Check your access or retry for a fresh security token.";
      setMessage({ text, error: true });
    } finally {
      request.current = null;
      if (!signal.aborted) setBusy(false);
    }
  }

  function saveOffer(event) {
    event.preventDefault();
    const buyQuantity = Number(buy);
    const freeQuantity = Number(free);
    if (!validPromoQuantity(buyQuantity) || !validPromoQuantity(freeQuantity)) {
      setMessage({ text: "Enter positive whole numbers for both quantities.", error: true });
      return;
    }
    void update({ enabled: true, buyQuantity, freeQuantity });
  }

  return (
    <section className="mt-4 pos-divider space-y-3 border-t pt-3" aria-label={`Promo for ${product.name ?? `product #${product.id}`}`}>
      <p className="font-medium">
        {configured ? `Buy ${saved.buyQuantity} Get ${saved.freeQuantity} Free · ${saved.enabled ? "Enabled" : "Disabled"}` : "No promo configured"}
      </p>
      <form onSubmit={saveOffer} className="space-y-2">
        <label className="pos-label">
          Buy quantity
          <input type="number" min="1" max="2147483647" step="1" required disabled={busy}
            value={buy} onChange={(event) => setBuy(event.target.value)} className="pos-input pos-numeric mt-1 font-normal" />
        </label>
        <label className="pos-label">
          Free quantity
          <input type="number" min="1" max="2147483647" step="1" required disabled={busy}
            value={free} onChange={(event) => setFree(event.target.value)} className="pos-input pos-numeric mt-1 font-normal" />
        </label>
        <button type="submit" disabled={busy} className="pos-button">
          Save and enable offer
        </button>
      </form>
      {configured && (
        <button type="button" disabled={busy} onClick={() => update({ enabled: !saved.enabled })} className="pos-button pos-button-secondary">
          {saved.enabled ? "Disable offer" : "Enable offer"}
        </button>
      )}
      {busy && <p role="status" className="pos-feedback pos-loading">Updating offer…</p>}
      {message && <p className={`pos-feedback ${message.error ? "pos-error" : "pos-success"}`} role={message.error ? "alert" : "status"}>{message.text}</p>}
    </section>
  );
}
