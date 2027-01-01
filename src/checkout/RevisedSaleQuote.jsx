import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useSession } from "../session/context";
import { previewPricing } from "./money";
import PricingBreakdown from "./PricingBreakdown";

export default function RevisedSaleQuote({ sale, onConfirm, onEdit }) {
  const { expireSession, staff } = useSession();
  const credit = sale.paymentMethod === "CREDIT";
  const [result, setResult] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      api.get("/getProducts", { signal }),
      api.get(`/api/v1/checkout/customers/${sale.customerId}`, { signal }),
    ]).then(([catalog, customer]) => {
      if (signal.aborted) return;
      const lines = sale.items.map(({ productId, quantity }) => ({ id: productId, quantity }));
      const pricing = previewPricing(lines, catalog.data, customer.data.member);
      if (credit && (staff.role !== "CASHIER" || customer.data.member !== true)) {
        setResult({ status: "credit-unavailable" });
        return;
      }
      setResult(pricing?.total === sale.expectedTotal
        ? { status: "ready", pricing }
        : { status: "changed-again" });
    }).catch((error) => {
      if (signal.aborted) return;
      if (error.response?.status === 401) expireSession();
      else setResult({ status: "failed" });
    });
    return () => controller.abort();
  }, [attempt, credit, expireSession, sale, staff.role]);

  function refresh() {
    setResult({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }

  return (
    <div className="space-y-3">
      <p className="pos-total">{credit ? "Updated credit balance" : "Updated cash total"}: ₱{sale.expectedTotal}</p>
      {!credit && <p>Payment method: Cash</p>}
      {result.status === "loading" && <p role="status" className="pos-feedback pos-loading">Refreshing the price breakdown…</p>}
      {result.status === "ready" && <PricingBreakdown pricing={result.pricing} />}
      {result.status === "failed" && <p role="alert" className="pos-feedback pos-error">Could not refresh the price breakdown.</p>}
      {result.status === "credit-unavailable" && <p role="alert" className="pos-feedback pos-error">Credit is no longer available for this customer. Edit the cart to continue.</p>}
      {result.status === "changed-again" && (
        <p role="alert" className="pos-feedback pos-error">Current pricing does not match the updated total. Refresh the breakdown or edit the cart to confirm a new total.</p>
      )}
      <button
        type="button"
        disabled={result.status !== "ready"}
        onClick={() => onConfirm(sale)}
        className="pos-button"
      >
        {credit ? "Confirm credit sale" : "Confirm paid cash sale"}
      </button>
      <button type="button" onClick={onEdit} className="pos-link ml-3">Edit cart</button>
      {(result.status === "failed" || result.status === "changed-again") && (
        <button type="button" onClick={refresh} className="pos-link ml-3">Refresh breakdown</button>
      )}
    </div>
  );
}
