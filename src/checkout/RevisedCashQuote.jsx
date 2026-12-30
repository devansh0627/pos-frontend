import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useSession } from "../session/context";
import { previewPricing } from "./money";
import PricingBreakdown from "./PricingBreakdown";

export default function RevisedCashQuote({ sale, onConfirm, onEdit }) {
  const { expireSession } = useSession();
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
      setResult(pricing?.total === sale.expectedTotal
        ? { status: "ready", pricing }
        : { status: "changed-again" });
    }).catch((error) => {
      if (signal.aborted) return;
      if (error.response?.status === 401) expireSession();
      else setResult({ status: "failed" });
    });
    return () => controller.abort();
  }, [attempt, expireSession, sale]);

  function refresh() {
    setResult({ status: "loading" });
    setAttempt((previous) => previous + 1);
  }

  return (
    <div className="space-y-3">
      <p className="font-semibold">Updated cash total: ₱{sale.expectedTotal}</p>
      {result.status === "loading" && <p role="status">Refreshing the price breakdown…</p>}
      {result.status === "ready" && <PricingBreakdown pricing={result.pricing} />}
      {result.status === "failed" && <p role="alert">Could not refresh the price breakdown.</p>}
      {result.status === "changed-again" && (
        <p role="alert">Current pricing does not match the updated total. Refresh the breakdown or edit the cart to confirm a new total.</p>
      )}
      <button
        type="button"
        disabled={result.status !== "ready"}
        onClick={() => onConfirm(sale)}
        className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-50"
      >
        Confirm paid cash sale
      </button>
      <button type="button" onClick={onEdit} className="ml-3 underline">Edit cart</button>
      {(result.status === "failed" || result.status === "changed-again") && (
        <button type="button" onClick={refresh} className="ml-3 underline">Refresh breakdown</button>
      )}
    </div>
  );
}
