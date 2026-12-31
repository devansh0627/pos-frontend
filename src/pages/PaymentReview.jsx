import { Link } from "react-router-dom";
import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";
import { usePaymentWrite } from "../payments/usePaymentWrite";

export default function PaymentReview() {
  const queue = useApiList("/api/v1/admin/payments/pending");
  const review = usePaymentWrite("queue", "review", queue.retry);

  return (
    <section className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-2xl font-bold">Payment review</h1>
      {review.message && <p role={review.message.error ? "alert" : "status"}>{review.message.text}</p>}
      {review.message?.payment && (
        <div className="flex flex-wrap gap-4">
          <Link className="underline" to={`/orders/pay/${review.message.payment.orderId}`}>View updated balance</Link>
          {review.message.payment.status === "APPROVED" && (
            <Link className="underline" to={`/payments/receipt/${review.message.payment.id}`}>Open approved payment receipt</Link>
          )}
        </div>
      )}
      {review.pending && (
        <div className="rounded border p-4">
          <p>Retained decision for payment #{review.pending.targetId}: {review.pending.body.decision}.</p>
          <button type="button" disabled={review.busy} onClick={() => review.submit()} className="underline disabled:opacity-50">
            {review.busy ? "Submitting…" : "Retry same decision"}
          </button>
        </div>
      )}
      <button type="button" onClick={queue.retry} className="underline">Refresh queue</button>
      <ListFeedback result={queue} label="pending payments" />
      {queue.items.length > 0 && (
        <ul className="divide-y rounded bg-white p-4">
          {queue.items.map((item) => (
            <li key={item.id} className="space-y-2 py-4">
              <h2 className="font-semibold">Payment #{item.id} · {item.customerName} · ₱{item.amount}</h2>
              <p>Collected by {item.cashierName} on {item.collectedOn}</p>
              <p>Proposed allocation: ₱{item.interestPaid} interest and ₱{item.principalPaid} principal</p>
              <Link className="block underline" to={`/orders/pay/${item.orderId}`}>View order balance</Link>
              <button type="button" disabled={Boolean(review.pending) || review.busy}
                onClick={() => review.submit(item.id, { decision: "APPROVED" })}
                className="mr-4 rounded bg-indigo-700 px-3 py-2 text-white disabled:opacity-50">Approve</button>
              <button type="button" disabled={Boolean(review.pending) || review.busy}
                onClick={() => review.submit(item.id, { decision: "REJECTED" })}
                className="rounded border px-3 py-2 disabled:opacity-50">Reject</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
