import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";

export default function ViewCustomers() {
  const customers = useApiList("/getCustomers");

  return (
    <section>
      <h1 className="mb-4 text-2xl font-bold">Customers</h1>
      <ListFeedback result={customers} label="customers" />
      <ul className="divide-y rounded-lg bg-white">
        {customers.items.map(({ id, name }) => (
          <li key={id} className="flex gap-4 p-3">
            <span className="text-gray-600">#{id}</span>
            <span>{name || "Name not recorded"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
