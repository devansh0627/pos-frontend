import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";

export default function ViewCustomers() {
  const customers = useApiList("/getCustomers");

  return (
    <section className="pos-page">
      <h1 className="pos-title">Customers</h1>
      <ListFeedback result={customers} label="customers" />
      <ul className="pos-surface pos-rows empty:hidden">
        {customers.items.map(({ id, name }) => (
          <li key={id} className="flex gap-4 px-4 py-3">
            <span className="pos-muted pos-numeric shrink-0">#{id}</span>
            <span className="font-semibold wrap-anywhere">{name || "Name not recorded"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
