import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useApiResource } from "../api/useApiResource";
import { useSession } from "../session/context";
import ResourceFeedback from "../payments/ResourceFeedback";
import { usePaymentWrite } from "../payments/usePaymentWrite";
import { formatInterestRate } from "../utils/formatInterestRate";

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
      <h1 className="pos-title">Credit balance and payments for order #{id}</h1>
      <Link className="pos-link" to="/viewOrders">Back to View Orders</Link>
      {payment.message && <p className={`pos-feedback ${payment.message.error ? "pos-error" : "pos-success"}`} role={payment.message.error ? "alert" : "status"}>{payment.message.text}</p>}
      {resource.status !== "ready" ? <ResourceFeedback resource={resource} label="Credit balance" /> : (
        <>
          <dl className="pos-surface pos-numeric grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 p-4 sm:p-5 [&>dd]:text-right [&>dd]:wrap-anywhere">
            <dt>Status</dt><dd>{summary.paymentStatus}{summary.overdue ? " · Overdue" : ""}</dd>
            <dt>Due date</dt><dd>{summary.dueDate}</dd>
            <dt>Daily interest rate</dt><dd>{formatInterestRate(summary.dailyInterestRate)}</dd>
            <dt>Balance as of</dt><dd>{summary.asOfDate}</dd>
            <dt>Principal</dt><dd>₱{summary.principal}</dd>
            <dt>Late interest</dt><dd>₱{summary.interest}</dd>
            <div className="pos-total col-span-2 flex flex-wrap justify-between gap-x-4 gap-y-1">
              <dt>Current outstanding</dt><dd className="text-xl">₱{summary.outstanding}</dd>
            </div>
          </dl>
          {summary.pendingPaymentId != null && <p role="status" className="pos-feedback pos-loading">Pending approval. The balance has not been reduced.</p>}
          <button type="button" className="pos-link" onClick={resource.reload}>Refresh balance</button>
          {staff.role === "CASHIER" && !payment.pending && summary.pendingPaymentId == null && summary.paymentStatus !== "PAID" && (
            <form className="pos-surface space-y-3 p-4 sm:p-5" onSubmit={(event) => {
              event.preventDefault();
              if (canSubmit) void payment.submit(Number(id), { amount: normalized });
            }}>
              <label className="pos-label">
                Payment amount (₱)
                <input inputMode="decimal" required value={amount} onChange={(event) => setAmount(event.target.value)}
                  className="pos-input pos-numeric mt-1 font-normal" />
              </label>
              {amount.trim() && !canSubmit && <p className="pos-feedback pos-error wrap-anywhere">Enter a positive amount up to ₱{summary.outstanding}, with up to two decimal places.</p>}
              <button type="button" className="pos-link mr-4" onClick={() => setAmount(summary.outstanding)}>Use full balance</button>
              <button type="submit" disabled={!canSubmit || payment.busy} className="pos-button">
                Submit payment
              </button>
            </form>
          )}
          <h2 className="text-xl font-semibold">Payment history</h2>
          {summary.payments.length === 0 ? <p>No payments submitted.</p> : (
            <ul className="pos-surface pos-rows pos-numeric px-4">
              {summary.payments.map((item) => (
                <li key={item.id} className="py-3">
                  <p>#{item.id} · ₱{item.amount} · {item.status === "PENDING" ? "Pending approval" : item.status}</p>
                  <p>Collected on {item.collectedOn}</p>
                  {item.status === "APPROVED" && (
                    <>
                      <p>Interest paid: ₱{item.interestPaid} · Principal paid: ₱{item.principalPaid}</p>
                      <Link className="pos-link" to={`/payments/receipt/${item.id}`}>View payment receipt</Link>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {staff.role === "CASHIER" && payment.pending && (
        <div className="pos-surface p-4">
          <p>Retained payment attempt: ₱{payment.pending.body.amount}. Retry only this attempt to check its outcome.</p>
          <button type="button" disabled={payment.busy} onClick={() => payment.submit()} className="pos-button pos-button-secondary mt-2">
            {payment.busy ? "Submitting…" : "Retry same payment"}
          </button>
        </div>
      )}
    </section>
  );
}
