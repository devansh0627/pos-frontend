import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client";
import { useSession } from "../session/context";

const storeTime = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Manila",
});

export default function SalesReceipt() {
  const { id } = useParams();
  return <SavedReceipt key={id} id={id} />;
}

function SavedReceipt({ id }) {
  const { expireSession } = useSession();
  const [result, setResult] = useState({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/api/v1/checkout/sales/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setResult({ status: "ready", receipt: data });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const status = error.response?.status;
        if (status === 401) expireSession();
        else setResult({ status: status === 403 || status === 404 ? "not-found" : "failed" });
      });
    return () => controller.abort();
  }, [attempt, expireSession, id]);

  if (result.status === "loading") return <p role="status">Loading receipt…</p>;
  if (result.status === "not-found") return <h1 className="text-2xl font-bold">Receipt not available</h1>;
  if (result.status === "failed") {
    return (
      <div>
        <p role="alert">Could not load the receipt.</p>
        <button type="button" className="underline" onClick={() => {
          setResult({ status: "loading" });
          setAttempt((previous) => previous + 1);
        }}>Try again</button>
      </div>
    );
  }

  const { receipt } = result;
  return (
    <article className="mx-auto max-w-2xl bg-white p-6 shadow print:p-0 print:shadow-none">
      <h1 className="text-2xl font-bold">Sales receipt #{receipt.id}</h1>
      <address className="mt-2 whitespace-pre-line not-italic">{receipt.storeAddress}</address>
      <p className="mt-2"><time dateTime={receipt.purchasedAt}>{storeTime.format(new Date(receipt.purchasedAt))}</time> (Philippine time)</p>
      <p>Customer: {receipt.customerName}</p>
      <p>Cashier: {receipt.cashierName}</p>
      <p>Payment: {receipt.paymentMethod === "CREDIT" ? "Credit sale" : "Paid in cash"}</p>
      {receipt.paymentMethod === "CREDIT" && (
        <>
          <p>Due date: {receipt.dueDate}</p>
          <p>Daily interest rate: {receipt.dailyInterestRate}%</p>
        </>
      )}
      <div className="my-4 overflow-x-auto print:overflow-visible">
        <table className="w-full text-left">
          <thead><tr className="border-b">
            <th scope="col">Product</th><th scope="col">Qty</th><th scope="col">Paid</th><th scope="col">Free</th>
            <th scope="col">Unit price</th><th scope="col">Promo savings</th><th scope="col">Member savings</th><th scope="col">Total</th>
          </tr></thead>
          <tbody>
            {receipt.items.map((line) => (
              <tr key={line.productId} className="border-b">
                <td>{line.productName}</td><td>{line.quantity}</td>
                <td>{line.paidQuantity}</td><td>{line.freeQuantity}</td>
                <td>₱{line.unitPrice}</td><td>₱{line.promoDiscount}</td>
                <td>₱{line.memberDiscount} ({line.discountPercent}%)</td><td>₱{line.lineTotal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="mb-4 grid grid-cols-2 gap-1">
        <dt>Subtotal</dt><dd>₱{receipt.subtotal}</dd>
        <dt>Promo savings</dt><dd>₱{receipt.promoDiscountTotal}</dd>
        <dt>Member savings</dt><dd>₱{receipt.memberDiscountTotal}</dd>
        <dt className="font-bold">{receipt.paymentMethod === "CREDIT" ? "Starting balance" : "Total"}</dt><dd className="font-bold">₱{receipt.total}</dd>
      </dl>
      <button type="button" onClick={() => window.print()} className="rounded bg-indigo-700 px-4 py-2 text-white print:hidden">
        Print receipt
      </button>
    </article>
  );
}
