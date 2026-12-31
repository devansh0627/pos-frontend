import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useSession } from "../session/context";

const staffLinks = [
  { label: "Create Order", to: "/addOrders" },
  { label: "View Orders", to: "/viewOrders" },
];

const adminLinks = [
  { label: "Dashboard", to: "/Dashboard" },
  { label: "Products", to: "/viewProducts" },
  { label: "Customers", to: "/viewCustomers" },
  { label: "Staff", to: "/staff" },
  { label: "Payment review", to: "/admin/payments" },
  { label: "Credit settings", to: "/admin/credit-settings" },
];

export default function Navbar() {
  const { staff, signOut } = useSession();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const links = staff.role === "ADMIN" ? [...adminLinks, ...staffLinks] : staffLinks;

  async function handleSignOut() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await signOut();
    } catch (error) {
      setError(error.response?.status === 403
        ? "The security token was rejected. Try signing out again."
        : "Could not sign out. Check the connection and try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <aside className="flex flex-col gap-4 bg-gray-800 p-4 text-white md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 print:hidden">
      <div>
        <p className="font-bold">POS</p>
        <p className="text-sm text-gray-300">{staff.name}</p>
      </div>
      <nav aria-label="Staff navigation" className="flex flex-wrap gap-2 md:flex md:flex-col">
        {links.map(({ label, to }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `rounded px-3 py-2 ${isActive ? "bg-yellow-400 text-black" : "hover:bg-gray-700"}`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="md:mt-auto">
        {error && <p role="alert" className="mb-2 text-sm text-red-200">{error}</p>}
        <button
          type="button"
          disabled={pending}
          onClick={handleSignOut}
          className="rounded border px-3 py-2 disabled:opacity-60"
        >
          {pending ? "Signing out…" : "Sign out"}
        </button>
      </div>
    </aside>
  );
}
