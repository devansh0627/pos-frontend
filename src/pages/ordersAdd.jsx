import { useCallback, useState } from "react";
import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";
import CustomerLookup from "../checkout/CustomerLookup";
import { useSession } from "../session/context";
import { previewPricing } from "../checkout/money";
import PricingBreakdown from "../checkout/PricingBreakdown";
import RevisedSaleQuote from "../checkout/RevisedSaleQuote";
import { useCashCheckout } from "../checkout/useCashCheckout";

export default function SalesTransaction() {
  const { staff } = useSession();
  const catalog = useApiList("/getProducts");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [lines, setLines] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [method, setMethod] = useState("CASH");
  const [customerSelection, setCustomerSelection] = useState(0);
  const checkout = useCashCheckout(staff.id, catalog.retry);
  const selected = catalog.items.find((product) => String(product.id) === productId);
  const requested = Number(quantity);
  const existingLine = lines.find((line) => line.id === selected?.id);
  const remaining = (selected?.quantity ?? 0) - (existingLine?.quantity ?? 0);
  const canAdd = selected && Number.isSafeInteger(requested) && requested > 0 && requested <= remaining;

  const canUseCredit = staff.role === "CASHIER" && customer?.member === true;
  const paymentMethod = canUseCredit ? method : "CASH";
  const pricing = previewPricing(lines, catalog.items, customer?.member);
  const sale = customer && lines.length > 0 && pricing ? {
    customerId: customer.id,
    items: lines.map(({ id, quantity }) => ({ productId: id, quantity })),
    expectedTotal: pricing.total,
    paymentMethod,
  } : null;
  const frozen = checkout.pending ?? (checkout.revisedSale && { payload: checkout.revisedSale });

  const changeCustomer = useCallback((next) => {
    setCustomer(next);
    if (!next?.member) setMethod("CASH");
  }, []);

  function editCart() {
    checkout.resetQuote();
    catalog.retry();
    changeCustomer(null);
    setCustomerSelection((previous) => previous + 1);
  }

  function addLine(event) {
    event.preventDefault();
    if (!canAdd) return;
    checkout.resetQuote();

    setLines((previous) => {
      if (existingLine) {
        return previous.map((line) =>
          line.id === selected.id ? { ...line, quantity: line.quantity + requested } : line,
        );
      }
      return [...previous, { id: selected.id, name: selected.name, quantity: requested }];
    });
    setQuantity("1");
  }

  return (
    <section className="mx-auto max-w-5xl rounded-xl bg-white p-6 shadow">
      <h1 className="mb-2 text-2xl font-bold">Create Order</h1>
      <p>Cashier: {staff.name}</p>
      {frozen && (
        <div className="my-4 rounded border p-3">
          <p>Customer #{frozen.payload.customerId} · {frozen.payload.paymentMethod === "CREDIT" ? "Buy on credit" : "Pay now · Cash"}</p>
          <ul className="list-disc pl-5">
            {frozen.payload.items.map(({ productId, quantity }) => (
              <li key={productId}>Product #{productId} × {quantity}</li>
            ))}
          </ul>
        </div>
      )}

      <div hidden={Boolean(frozen)}>
        <CustomerLookup key={customerSelection} onCustomerChange={changeCustomer} />

        <div className="my-6 rounded-lg bg-gray-100 p-4">
          <h2 className="mb-3 font-semibold">Add catalog item</h2>
          <ListFeedback result={catalog} label="products" />
          {catalog.items.length > 0 && (
            <form onSubmit={addLine} className="flex flex-wrap items-end gap-4">
              <label className="min-w-48 flex-1">
                <span id="checkout-product-label">Product</span>
                <select aria-labelledby="checkout-product-label" value={productId} onChange={(event) => setProductId(event.target.value)} className="mt-1 w-full rounded border p-2" required>
                  <option value="">Select a product</option>
                  {catalog.items.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name} (#{product.id}) · {product.quantity ?? 0} in stock
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Total units handed over
                <input type="number" min="1" step="1" required value={quantity} onChange={(event) => setQuantity(event.target.value)} className="mt-1 block w-24 rounded border p-2" />
              </label>
              <button type="submit" disabled={!canAdd} className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-50">
                Add to draft
              </button>
              {selected && <p className="w-full text-sm text-gray-600">{remaining} available to add</p>}
            </form>
          )}
        </div>

        {lines.length > 0 && (
          <ul aria-label="Draft items" className="mb-4 divide-y">
            {lines.map((line) => (
              <li key={line.id} className="flex items-center justify-between gap-4 py-2">
                <span>{line.name} (#{line.id}) × {line.quantity}</span>
                <button type="button" onClick={() => {
                  checkout.resetQuote();
                  setLines((previous) => previous.filter(({ id }) => id !== line.id));
                }} className="underline">
                  Remove<span className="sr-only"> {line.name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3">
        {checkout.error && <p role="alert" className="text-red-700">{checkout.error}</p>}
        {!frozen && customer && lines.length > 0 && pricing === null && catalog.status === "ready" && (
          <p role="status">Cannot calculate the total. Check the customer and catalog items.</p>
        )}
        {checkout.pending && !checkout.busy && (
          <p>Retry the same payment attempt to confirm whether it was recorded.</p>
        )}
        {checkout.revisedSale && !checkout.pending ? (
          <RevisedSaleQuote sale={checkout.revisedSale} onConfirm={checkout.confirm} onEdit={editCart} />
        ) : (
          <>
            {!checkout.pending && canUseCredit && (
              <label className="block">
                Payment timing
                <select value={method} onChange={(event) => setMethod(event.target.value)} className="ml-2 rounded border p-2">
                  <option value="CASH">Pay now</option>
                  <option value="CREDIT">Buy on credit</option>
                </select>
              </label>
            )}
            {!checkout.pending && paymentMethod === "CASH" && <p>Payment method: Cash</p>}
            {!checkout.pending && sale && <PricingBreakdown pricing={pricing} />}
            {(checkout.pending || sale) && (
              <p className="font-semibold">
                {checkout.pending
                  ? "Confirmed amount"
                  : paymentMethod === "CREDIT" ? "Estimated credit balance" : "Estimated cash total"}: ₱{(checkout.pending?.payload ?? sale).expectedTotal}
              </p>
            )}
            <button
              type="button"
              disabled={checkout.busy || (!sale && !checkout.pending)}
              onClick={() => checkout.confirm(sale)}
              className="rounded bg-indigo-700 px-4 py-2 text-white disabled:opacity-50"
            >
              {checkout.busy ? "Confirming…" : checkout.pending ? "Retry same sale"
                : paymentMethod === "CREDIT" ? "Confirm credit sale" : "Confirm paid cash sale"}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
