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
    <section className="pos-page">
      <h1 className="pos-title mb-1">Create Order</h1>
      <p className="pos-muted mb-5">Cashier: {staff.name}</p>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div>
          {frozen && (
            <div className="pos-surface p-4">
              <p>Customer #{frozen.payload.customerId} · {frozen.payload.paymentMethod === "CREDIT" ? "Buy on credit" : "Pay now · Cash"}</p>
              <ul className="list-disc pl-5">
                {frozen.payload.items.map(({ productId, quantity }) => (
                  <li key={productId}>Product #{productId} × {quantity}</li>
                ))}
              </ul>
            </div>
          )}
          <div hidden={Boolean(frozen)} className="space-y-4">
            <CustomerLookup key={customerSelection} onCustomerChange={changeCustomer} />

            <div className="pos-surface p-4 sm:p-5">
              <h2 className="mb-3 text-lg font-semibold">Add catalog item</h2>
              <ListFeedback result={catalog} label="products" />
              {catalog.items.length > 0 && (
                <form onSubmit={addLine} className="flex flex-wrap items-end gap-4">
                  <label className="pos-label w-full sm:min-w-48 sm:flex-1">
                    <span id="checkout-product-label">Product</span>
                    <select aria-labelledby="checkout-product-label" value={productId} onChange={(event) => setProductId(event.target.value)} className="pos-input mt-1 font-normal" required>
                      <option value="">Select a product</option>
                      {catalog.items.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name} (#{product.id}) · {product.quantity ?? 0} in stock
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="pos-label">
                    Total units handed over
                    <input type="number" min="1" step="1" required value={quantity} onChange={(event) => setQuantity(event.target.value)} className="pos-input pos-numeric mt-1 w-24 font-normal" />
                  </label>
                  <button type="submit" disabled={!canAdd} className="pos-button">
                    Add to draft
                  </button>
                  {selected && <p className="pos-muted pos-numeric w-full text-sm">{remaining} available to add</p>}
                </form>
              )}
            </div>

            {lines.length > 0 && (
              <ul aria-label="Draft items" className="pos-surface pos-rows">
                {lines.map((line) => (
                  <li key={line.id} className="flex items-center justify-between gap-4 p-4">
                    <span className="pos-numeric font-semibold wrap-anywhere">{line.name} (#{line.id}) × {line.quantity}</span>
                    <button type="button" onClick={() => {
                      checkout.resetQuote();
                      setLines((previous) => previous.filter(({ id }) => id !== line.id));
                    }} className="pos-link">
                      Remove<span className="sr-only"> {line.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="pos-surface space-y-3 p-4 sm:p-5">
          <h2 className="text-lg font-semibold">Payment</h2>
          {checkout.error && <p role="alert" className="pos-feedback pos-error">{checkout.error}</p>}
          {!frozen && customer && lines.length > 0 && pricing === null && catalog.status === "ready" && (
            <p role="status" className="pos-feedback pos-error">Cannot calculate the total. Check the customer and catalog items.</p>
          )}
          {checkout.pending && !checkout.busy && (
            <p>Retry the same payment attempt to confirm whether it was recorded.</p>
          )}
          {checkout.revisedSale && !checkout.pending ? (
            <RevisedSaleQuote sale={checkout.revisedSale} onConfirm={checkout.confirm} onEdit={editCart} />
          ) : (
            <>
              {!checkout.pending && canUseCredit && (
                <label className="pos-label">
                  Payment timing
                  <select value={method} onChange={(event) => setMethod(event.target.value)} className="pos-input mt-1 font-normal">
                    <option value="CASH">Pay now</option>
                    <option value="CREDIT">Buy on credit</option>
                  </select>
                </label>
              )}
              {!checkout.pending && paymentMethod === "CASH" && <p>Payment method: Cash</p>}
              {!checkout.pending && sale && <PricingBreakdown pricing={pricing} />}
              {(checkout.pending || sale) && (
                <p className="pos-total flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span>{checkout.pending
                    ? "Confirmed amount"
                    : paymentMethod === "CREDIT" ? "Estimated credit balance" : "Estimated cash total"}</span>
                  <strong className="text-xl">₱{(checkout.pending?.payload ?? sale).expectedTotal}</strong>
                </p>
              )}
              <button
                type="button"
                disabled={checkout.busy || (!sale && !checkout.pending)}
                onClick={() => checkout.confirm(sale)}
                className="pos-button"
              >
                {checkout.busy ? "Confirming…" : checkout.pending ? "Retry same sale"
                  : paymentMethod === "CREDIT" ? "Confirm credit sale" : "Confirm paid cash sale"}
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
