import { Link } from "react-router-dom";
import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";
import { usePaymentWrite } from "../payments/usePaymentWrite";

export default function PaymentReview() {
  const queue = useApiList("/api/v1/admin/payments/pending");
  const review = usePaymentWrite("queue", "review", queue.retry);

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <h1 className="pos-title">Payment review</h1>
      {review.message && <p className={`pos-feedback ${review.message.error ? "pos-error" : "pos-success"}`} role={review.message.error ? "alert" : "status"}>{review.message.text}</p>}
      {review.message?.payment && (
        <div className="flex flex-wrap gap-4">
          <Link className="pos-link" to={`/orders/pay/${review.message.payment.orderId}`}>View updated balance</Link>
          {review.message.payment.status === "APPROVED" && (
            <Link className="pos-link" to={`/payments/receipt/${review.message.payment.id}`}>Open approved payment receipt</Link>
          )}
        </div>
      )}
      {review.pending && (
        <div className="pos-surface p-4">
          <p>Retained decision for payment #{review.pending.targetId}: {review.pending.body.decision}.</p>
          <button type="button" disabled={review.busy} onClick={() => review.submit()} className="pos-button pos-button-secondary mt-2">
            {review.busy ? "Submitting…" : "Retry same decision"}
          </button>
        </div>
      )}
      <button type="button" onClick={queue.retry} className="pos-link cursor-pointer">Refresh queue</button>
      <ListFeedback result={queue} label="pending payments" />
      {queue.items.length > 0 && (
        <ul className="pos-surface pos-rows pos-numeric px-4">
          {queue.items.map((item) => (
            <li key={item.id} className="space-y-2 py-4">
              <h2 className="font-semibold wrap-anywhere">Payment #{item.id} · {item.customerName} · ₱{item.amount}</h2>
              <p>Collected by {item.cashierName} on {item.collectedOn}</p>
              <p>Proposed allocation: ₱{item.interestPaid} interest and ₱{item.principalPaid} principal</p>
              <Link className="pos-link block" to={`/orders/pay/${item.orderId}`}>View order balance</Link>
              <button type="button" disabled={Boolean(review.pending) || review.busy}
                onClick={() => review.submit(item.id, { decision: "APPROVED" })}
                className="pos-button mr-3">Approve</button>
              <button type="button" disabled={Boolean(review.pending) || review.busy}
                onClick={() => review.submit(item.id, { decision: "REJECTED" })}
                className="pos-button pos-button-secondary">Reject</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
