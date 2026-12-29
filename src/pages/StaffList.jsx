import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";

export default function StaffList() {
  const staff = useApiList("/getUsers");

  return (
    <section>
      <h1 className="mb-4 text-2xl font-bold">Staff</h1>
      <ListFeedback result={staff} label="staff accounts" />
      <ul className="divide-y rounded-lg bg-white">
        {staff.items.map(({ id, name, role }) => (
          <li key={id} className="flex justify-between gap-4 p-3">
            <span>{name || `Staff #${id}`}</span>
            <span className="text-gray-600">{role ?? "Role not recorded"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
