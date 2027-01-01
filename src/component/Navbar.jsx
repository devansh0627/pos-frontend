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
    <header className="pos-header print:hidden">
      <div className="pos-header-bar">
        <div className="min-w-0">
          <p className="text-base font-bold">POS</p>
          <p className="pos-muted text-sm wrap-anywhere">{staff.name}</p>
        </div>
        <button
          type="button"
          disabled={pending}
          onClick={handleSignOut}
          className="pos-button pos-button-secondary"
        >
          {pending ? "Signing out…" : "Sign out"}
        </button>
      </div>
      <nav aria-label="Staff navigation" className="flex flex-wrap gap-x-1 gap-y-2">
        {links.map(({ label, to }) => (
          <NavLink
            key={to}
            to={to}
            className="pos-nav-link"
          >
            {label}
          </NavLink>
        ))}
      </nav>
      {error && <p role="alert" className="pos-feedback pos-error">{error}</p>}
    </header>
  );
}
