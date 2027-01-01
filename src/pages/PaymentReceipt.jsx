import { Link, useParams } from "react-router-dom";
import { useApiResource } from "../api/useApiResource";
import { decimalAmount, toCentavos } from "../checkout/money";
import ResourceFeedback from "../payments/ResourceFeedback";
import { formatInterestRate } from "../utils/formatInterestRate";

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
  return <PaymentReceiptDetails receipt={receipt} />;
}

function totalPaidThrough(receipt, payments) {
  if (!Array.isArray(payments) || !payments.some((payment) =>
    payment.id === receipt.id && payment.status === "APPROVED")) return null;

  let total = toCentavos(receipt.amount);
  if (total === null) return null;

  // Payments for an order are submitted in ID order, with only one pending at a time.
  for (const payment of payments) {
    if (payment.status !== "APPROVED" || payment.id >= receipt.id) continue;
    const amount = toCentavos(payment.amount);
    if (amount === null) return null;
    total += amount;
  }
  return decimalAmount(total);
}

function PaymentReceiptDetails({ receipt }) {
  const history = useApiResource(`/api/v1/checkout/sales/${receipt.orderId}/payments`);
  const totalPaid = history.status === "ready" ? totalPaidThrough(receipt, history.data?.payments) : null;

  if (history.status !== "ready") return <ResourceFeedback resource={history} label="Payment history" />;
  if (totalPaid === null) {
    return (
      <div>
        <p role="alert">Could not verify the total paid through this payment.</p>
        <button type="button" className="underline" onClick={history.reload}>Try again</button>
      </div>
    );
  }

  return (
    <article className="thermal-receipt mx-auto max-w-xl space-y-3 bg-white p-6 shadow print:p-0 print:shadow-none">
      <h1 className="text-2xl font-bold">Payment receipt #{receipt.id}</h1>
      <p>Order #{receipt.orderId} · {receipt.customerName}</p>
      <p>Collected by {receipt.cashierName}: {manilaTime.format(new Date(receipt.collectedAt))} (Philippine time)</p>
      <p>Approved by {receipt.reviewerName}: {manilaTime.format(new Date(receipt.reviewedAt))} (Philippine time)</p>
      <p>Due date: {receipt.dueDate} · Daily rate: {formatInterestRate(receipt.dailyInterestRate)}</p>
      <dl className="thermal-totals grid grid-cols-2 gap-2">
        <div className="contents"><dt>This payment</dt><dd>₱{receipt.amount}</dd></div>
        <div className="contents"><dt>Total paid through this payment</dt><dd>₱{totalPaid}</dd></div>
        <div className="contents"><dt>Balance after this payment</dt><dd>₱{receipt.outstandingAfterPayment}</dd></div>
        <div className="contents"><dt>Interest paid</dt><dd>₱{receipt.interestPaid}</dd></div>
        <div className="contents"><dt>Principal paid</dt><dd>₱{receipt.principalPaid}</dd></div>
        <div className="contents"><dt>Interest remaining</dt><dd>₱{receipt.interestRemaining}</dd></div>
        <div className="contents"><dt>Principal remaining</dt><dd>₱{receipt.principalRemaining}</dd></div>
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
