import { Link, useLocation } from "react-router-dom";
import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";

export default function ViewCustomers() {
  const customers = useApiList("/getCustomers");
  const createdId = useLocation().state?.createdId;

  return (
    <section className="pos-page">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="pos-title mb-0">Customers</h1>
        <Link to="/addCustomers" className="pos-button">Add customer</Link>
      </div>
      {createdId && <p role="status" className="pos-feedback pos-success mb-4">Customer #{createdId} saved.</p>}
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
