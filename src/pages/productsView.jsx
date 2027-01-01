import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";
import PromoControls from "../products/PromoControls";

export default function ProductList() {
  const catalog = useApiList("/getProducts");

  return (
    <section className="pos-page">
      <h1 className="pos-title">Products</h1>
      <ListFeedback result={catalog} label="products" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {catalog.items.map((product) => {
          const { id, name, imageUrl, price, quantity } = product;
          return (
            <article key={id} className="pos-surface min-w-0 p-4 sm:p-5">
              {imageUrl && <img src={imageUrl} alt="" className="mb-3 h-32 w-full rounded object-cover" />}
              <h2 className="text-lg font-semibold wrap-anywhere">{name || `Product #${id}`}</h2>
              <p className="pos-numeric mt-1 text-xl font-bold text-(--pos-teal)">{Number.isFinite(price) ? `₱${price.toFixed(2)}` : "Price unavailable"}</p>
              <p className="pos-muted pos-numeric mt-1 text-sm">Stock: {quantity ?? "Not recorded"}</p>
              <PromoControls product={product} />
            </article>
          );
        })}
      </div>
    </section>
  );
}
