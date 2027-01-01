import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client";
import { useSession } from "../session/context";
import { formatInterestRate } from "../utils/formatInterestRate";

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
    <article className="thermal-receipt mx-auto max-w-2xl bg-white p-4 shadow sm:p-6 print:p-0 print:shadow-none">
      <h1 className="text-2xl font-bold">Sales receipt #{receipt.id}</h1>
      <address className="mt-2 whitespace-pre-line not-italic">{receipt.storeAddress}</address>
      <p className="mt-2"><time dateTime={receipt.purchasedAt}>{storeTime.format(new Date(receipt.purchasedAt))}</time> (Philippine time)</p>
      <p>Customer: {receipt.customerName}</p>
      <p>Cashier: {receipt.cashierName}</p>
      {receipt.paymentMethod === "CREDIT" && (
        <>
          <p>Sale type: Buy on credit</p>
          <p>Due date: {receipt.dueDate}</p>
          <p>Daily interest rate: {formatInterestRate(receipt.dailyInterestRate)}</p>
        </>
      )}
      {receipt.paymentMethod === "CASH" && (
        <>
          <p>Payment received at checkout</p>
          <p>Payment method: Cash</p>
        </>
      )}
      <ReceiptItems items={receipt.items} />
      <dl className="thermal-totals mb-4 grid grid-cols-2 gap-1">
        <div className="contents"><dt>Subtotal</dt><dd>₱{receipt.subtotal}</dd></div>
        {Number(receipt.promoDiscountTotal) > 0 && (
          <div className="contents"><dt>Promo savings</dt><dd>₱{receipt.promoDiscountTotal}</dd></div>
        )}
        {Number(receipt.memberDiscountTotal) > 0 && (
          <div className="contents"><dt>Member savings</dt><dd>₱{receipt.memberDiscountTotal}</dd></div>
        )}
        <div className="contents"><dt className="font-bold">{receipt.paymentMethod === "CREDIT" ? "Starting balance" : "Total"}</dt><dd className="font-bold">₱{receipt.total}</dd></div>
      </dl>
      <button type="button" onClick={() => window.print()} className="rounded bg-indigo-700 px-4 py-2 text-white print:hidden">
        Print receipt
      </button>
    </article>
  );
}

function ReceiptItems({ items }) {
  const quantityCell = "px-1 py-2 text-center tabular-nums sm:px-2";
  const amountCell = "px-1 py-2 text-right tabular-nums sm:px-2";

  return (
    <div className="thermal-items my-4 overflow-x-auto print:overflow-visible">
      <table className="w-full border-collapse text-left text-sm print:table-fixed print:text-xs">
        <colgroup>
          <col className="print:w-[43%]" />
          <col className="print:w-[11%]" />
          <col className="print:w-[23%]" />
          <col className="print:w-[23%]" />
        </colgroup>
        <thead>
          <tr className="border-b">
            <th scope="col" className="py-2 pr-2">Product</th>
            <th scope="col" className={quantityCell}>Qty</th>
            <th scope="col" className={amountCell}>Unit price</th>
            <th scope="col" className={amountCell}>Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((line) => (
            <tr key={line.productId} className="break-inside-avoid border-b align-top">
              <td className="py-2 pr-2 [overflow-wrap:anywhere]">
                {line.productName}
                {line.freeQuantity > 0 && (
                  <p className="mt-1 text-xs text-gray-700">{line.paidQuantity} paid · {line.freeQuantity} free</p>
                )}
              </td>
              <td className={quantityCell}>{line.quantity}</td>
              <td className={amountCell}><span className="whitespace-nowrap">₱{line.unitPrice}</span></td>
              <td className={amountCell}><span className="whitespace-nowrap">₱{line.lineTotal}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
