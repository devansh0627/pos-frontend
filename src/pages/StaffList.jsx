import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";

export default function StaffList() {
  const staff = useApiList("/getUsers");

  return (
    <section className="pos-page">
      <h1 className="pos-title">Staff</h1>
      <ListFeedback result={staff} label="staff accounts" />
      <ul className="pos-surface pos-rows empty:hidden">
        {staff.items.map(({ id, name, role }) => (
          <li key={id} className="flex justify-between gap-4 px-4 py-3">
            <span className="font-semibold wrap-anywhere">{name || `Staff #${id}`}</span>
            <span className="pos-muted">{role ?? "Role not recorded"}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
