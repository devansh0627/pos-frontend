import { useState } from "react";
import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";
import CustomerLookup from "../checkout/CustomerLookup";
import { useSession } from "../session/context";

export default function SalesTransaction() {
  const { staff } = useSession();
  const catalog = useApiList("/getProducts");
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [lines, setLines] = useState([]);
  const selected = catalog.items.find((product) => String(product.id) === productId);
  const requested = Number(quantity);
  const existingLine = lines.find((line) => line.id === selected?.id);
  const remaining = (selected?.quantity ?? 0) - (existingLine?.quantity ?? 0);
  const canAdd = selected && Number.isSafeInteger(requested) && requested > 0 && requested <= remaining;

  function addLine(event) {
    event.preventDefault();
    if (!canAdd) return;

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
      <p className="mt-2 text-gray-600">Draft only. Final pricing and sale submission are not available yet.</p>

      <CustomerLookup />

      <div className="my-6 rounded-lg bg-gray-100 p-4">
        <h2 className="mb-3 font-semibold">Add catalog item</h2>
        <ListFeedback result={catalog} label="products" />
        {catalog.items.length > 0 && (
          <form onSubmit={addLine} className="flex flex-wrap items-end gap-4">
            <label className="min-w-48 flex-1">
              Product
              <select value={productId} onChange={(event) => setProductId(event.target.value)} className="mt-1 w-full rounded border p-2" required>
                <option value="">Select a product</option>
                {catalog.items.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.name} (#{product.id}) · {product.quantity ?? 0} in stock
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantity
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
              <button type="button" onClick={() => setLines((previous) => previous.filter(({ id }) => id !== line.id))} className="underline">
                Remove<span className="sr-only"> {line.name}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <button type="button" disabled className="rounded bg-gray-200 px-4 py-2 text-gray-600">
        Save order
      </button>
    </section>
  );
}
