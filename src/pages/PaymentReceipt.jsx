import { Link, useParams } from "react-router-dom";
import { useApiResource } from "../api/useApiResource";
import ResourceFeedback from "../payments/ResourceFeedback";

const manilaTime = new Intl.DateTimeFormat("en-PH", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila",
});

export default function PaymentReceipt() {
  const { id } = useParams();
  return <ApprovedPaymentReceipt key={id} id={id} />;
}

function ApprovedPaymentReceipt({ id }) {
  const resource = useApiResource(`/api/v1/checkout/payments/${encodeURIComponent(id)}/receipt`);
  if (resource.status !== "ready") return <ResourceFeedback resource={resource} label="Payment receipt" />;
  const receipt = resource.data;
  if (receipt.status !== "APPROVED") return <p role="alert">Payment receipt not available.</p>;

  return (
    <article className="mx-auto max-w-xl space-y-3 bg-white p-6 shadow print:p-0 print:shadow-none">
      <h1 className="text-2xl font-bold">Payment receipt #{receipt.id}</h1>
      <p>Order #{receipt.orderId} · {receipt.customerName}</p>
      <p>Collected by {receipt.cashierName}: {manilaTime.format(new Date(receipt.collectedAt))} (Philippine time)</p>
      <p>Approved by {receipt.reviewerName}: {manilaTime.format(new Date(receipt.reviewedAt))} (Philippine time)</p>
      <p>Due date: {receipt.dueDate} · Daily rate: {receipt.dailyInterestRate}%</p>
      <dl className="grid grid-cols-2 gap-2">
        <dt>Amount collected</dt><dd>₱{receipt.amount}</dd>
        <dt>Interest paid</dt><dd>₱{receipt.interestPaid}</dd>
        <dt>Principal paid</dt><dd>₱{receipt.principalPaid}</dd>
        <dt>Interest remaining</dt><dd>₱{receipt.interestRemaining}</dd>
        <dt>Principal remaining</dt><dd>₱{receipt.principalRemaining}</dd>
        <dt>Outstanding after payment</dt><dd>₱{receipt.outstandingAfterPayment}</dd>
      </dl>
      <div className="flex gap-4 print:hidden">
        <button type="button" onClick={() => window.print()} className="rounded bg-indigo-700 px-4 py-2 text-white">
          Print payment receipt
        </button>
        <Link className="self-center underline" to={`/orders/pay/${receipt.orderId}`}>View current balance</Link>
      </div>
    </article>
  );
}
