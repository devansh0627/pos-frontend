import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useApiResource } from "../api/useApiResource";
import { useSession } from "../session/context";
import ResourceFeedback from "../payments/ResourceFeedback";
import { usePaymentWrite } from "../payments/usePaymentWrite";

function decimalPayment(input) {
  const match = /^(\d{1,27})(?:\.(\d{1,2}))?$/.exec(input.trim());
  return match ? `${BigInt(match[1])}.${(match[2] ?? "").padEnd(2, "0")}` : null;
}

export default function OrderPayments() {
  const { id } = useParams();
  return <OrderPaymentDetail key={id} id={id} />;
}

function OrderPaymentDetail({ id }) {
  const { staff } = useSession();
  const resource = useApiResource(`/api/v1/checkout/sales/${encodeURIComponent(id)}/payments`);
  const [amount, setAmount] = useState("");
  const payment = usePaymentWrite(id, "collection", () => {
    setAmount("");
    resource.reload();
  });

  useEffect(() => {
    // A reviewer may have acted while the cashier was in another tab.
    window.addEventListener("focus", resource.reload);
    return () => window.removeEventListener("focus", resource.reload);
  }, [resource.reload]);

  const summary = resource.data;
  const normalized = decimalPayment(amount);
  const canSubmit = normalized && normalized !== "0.00" && summary
    && BigInt(normalized.replace(".", "")) <= BigInt(summary.outstanding.replace(".", ""));

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Credit balance and payments for order #{id}</h1>
      <Link className="underline" to="/viewOrders">Back to View Orders</Link>
      {payment.message && <p role={payment.message.error ? "alert" : "status"}>{payment.message.text}</p>}
      {resource.status !== "ready" ? <ResourceFeedback resource={resource} label="Credit balance" /> : (
        <>
          <dl className="grid grid-cols-2 gap-2 rounded bg-white p-4">
            <dt>Status</dt><dd>{summary.paymentStatus}{summary.overdue ? " · Overdue" : ""}</dd>
            <dt>Due date</dt><dd>{summary.dueDate}</dd>
            <dt>Daily interest rate</dt><dd>{summary.dailyInterestRate}%</dd>
            <dt>Balance as of</dt><dd>{summary.asOfDate}</dd>
            <dt>Principal</dt><dd>₱{summary.principal}</dd>
            <dt>Late interest</dt><dd>₱{summary.interest}</dd>
            <dt className="font-bold">Current outstanding</dt><dd className="font-bold">₱{summary.outstanding}</dd>
          </dl>
          {summary.pendingPaymentId != null && <p role="status">Pending approval. The balance has not been reduced.</p>}
          <button type="button" className="underline" onClick={resource.reload}>Refresh balance</button>
          {staff.role === "CASHIER" && !payment.pending && summary.pendingPaymentId == null && summary.paymentStatus !== "PAID" && (
            <form className="space-y-2 rounded bg-white p-4" onSubmit={(event) => {
              event.preventDefault();
              if (canSubmit) void payment.submit(Number(id), { amount: normalized });
            }}>
              <label className="block">
                Payment amount (₱)
                <input inputMode="decimal" required value={amount} onChange={(event) => setAmount(event.target.value)}
                  className="ml-2 rounded border p-2" />
              </label>
              {amount.trim() && !canSubmit && <p>Enter a positive amount up to ₱{summary.outstanding}, with up to two decimal places.</p>}
              <button type="button" className="mr-4 underline" onClick={() => setAmount(summary.outstanding)}>Use full balance</button>
              <button type="submit" disabled={!canSubmit || payment.busy} className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-50">
                Submit payment
              </button>
            </form>
          )}
          <h2 className="text-xl font-semibold">Payment history</h2>
          {summary.payments.length === 0 ? <p>No payments submitted.</p> : (
            <ul className="divide-y rounded bg-white p-4">
              {summary.payments.map((item) => (
                <li key={item.id} className="py-3">
                  <p>#{item.id} · ₱{item.amount} · {item.status === "PENDING" ? "Pending approval" : item.status}</p>
                  <p>Collected on {item.collectedOn}</p>
                  {item.status === "APPROVED" && (
                    <>
                      <p>Interest paid: ₱{item.interestPaid} · Principal paid: ₱{item.principalPaid}</p>
                      <Link className="underline" to={`/payments/receipt/${item.id}`}>View payment receipt</Link>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {staff.role === "CASHIER" && payment.pending && (
        <div className="rounded border p-4">
          <p>Retained payment attempt: ₱{payment.pending.body.amount}. Retry only this attempt to check its outcome.</p>
          <button type="button" disabled={payment.busy} onClick={() => payment.submit()} className="underline disabled:opacity-50">
            {payment.busy ? "Submitting…" : "Retry same payment"}
          </button>
        </div>
      )}
    </section>
  );
}
