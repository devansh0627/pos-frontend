import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";
import PromoControls from "../products/PromoControls";

export default function ProductList() {
  const catalog = useApiList("/getProducts");

  return (
    <section>
      <h1 className="mb-4 text-2xl font-bold">Products</h1>
      <ListFeedback result={catalog} label="products" />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {catalog.items.map((product) => {
          const { id, name, imageUrl, price, quantity } = product;
          return (
            <article key={id} className="rounded-lg bg-white p-4 shadow">
              {imageUrl && <img src={imageUrl} alt="" className="mb-3 h-32 w-full rounded object-cover" />}
              <h2 className="font-semibold">{name || `Product #${id}`}</h2>
              <p>{Number.isFinite(price) ? `₱${price.toFixed(2)}` : "Price unavailable"}</p>
              <p className="text-sm text-gray-600">Stock: {quantity ?? "Not recorded"}</p>
              <PromoControls product={product} />
            </article>
          );
        })}
      </div>
    </section>
  );
}
