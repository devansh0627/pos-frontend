import { useState } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import Navbar from "./component/Navbar";
import ViewCustomers from "./pages/customersView";
import Dashboard from "./pages/Dashboard";
import ProductList from "./pages/productsView";
import SalesTransaction from "./pages/ordersAdd";
import ViewOrders from "./pages/ordersView";
import SalesReceipt from "./pages/SalesReceipt";
import StaffSignIn from "./pages/StaffSignIn";
import StaffList from "./pages/StaffList";
import OrderPayments from "./pages/OrderPayments";
import PaymentReview from "./pages/PaymentReview";
import PaymentReceipt from "./pages/PaymentReceipt";
import CreditSettings from "./pages/CreditSettings";
import AddProduct from "./pages/AddProduct";
import AddCustomer from "./pages/AddCustomer";
import SessionProvider from "./session/SessionProvider";
import { useSession } from "./session/context";

function StaffLayout() {
  const { status } = useSession();
  if (status === "signed-out") return <Navigate to="/login" replace />;

  return (
    <div className="pos-shell min-h-screen">
      <Navbar />
      <main className="min-w-0 p-4 md:p-6 print:p-0">
        <Outlet />
      </main>
    </div>
  );
}

function AdminOnly() {
  const { staff } = useSession();
  if (staff.role !== "ADMIN") return <h1 className="text-2xl font-bold">Access denied</h1>;
  return <Outlet />;
}

function Unavailable({ title }) {
  return (
    <section>
      <h1 className="mb-2 text-2xl font-bold">{title}</h1>
      <p>This workflow is not available yet.</p>
    </section>
  );
}

function StaffSessionChanged() {
  const { previousStaff, staff, recheckSession, signOut } = useSession();
  const [switching, setSwitching] = useState(false);
  const [failed, setFailed] = useState(false);

  async function switchBack() {
    setSwitching(true);
    setFailed(false);
    try {
      await signOut();
    } catch {
      setFailed(true);
      setSwitching(false);
    }
  }

  return (
    <main className="mx-auto mt-16 max-w-lg space-y-4 rounded-xl bg-white p-6 shadow">
      <h1 className="text-2xl font-bold">Staff session changed</h1>
      <p>This tab was using {previousStaff.name}. The current session is {staff.name}. Any pending sale stays with the original cashier.</p>
      {failed && <p role="alert">Could not sign out. Check the connection and try again.</p>}
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={switching} onClick={() => recheckSession(staff.id)} className="rounded bg-indigo-700 px-4 py-2 text-white">
          Continue as {staff.name}
        </button>
        <button type="button" disabled={switching} onClick={switchBack} className="rounded border px-4 py-2">
          Sign out to switch back
        </button>
      </div>
    </main>
  );
}

function AppRoutes() {
  const { status, staff, recheckSession } = useSession();

  if (status === "loading") {
    return <main className="p-6"><p role="status">Checking staff session…</p></main>;
  }

  if (status === "unavailable") {
    return (
      <main className="p-6">
        <p role="alert">Could not check your staff session.</p>
        <button className="mt-2 underline" onClick={() => recheckSession()}>Try again</button>
      </main>
    );
  }

  if (status === "changed") return <StaffSessionChanged />;

  const home = staff?.role === "ADMIN" ? "/Dashboard" : "/addOrders";
  const homeOrLogin = staff ? home : "/login";
  return (
    <Routes>
      <Route path="/login" element={staff ? <Navigate to={home} replace /> : <StaffSignIn />} />
      <Route path="/Signup" element={<Navigate to={homeOrLogin} replace />} />
      <Route element={<StaffLayout />}>
        <Route path="/addOrders" element={<SalesTransaction />} />
        <Route path="/viewOrders" element={<ViewOrders />} />
        <Route path="/orders/receipt/:id" element={<SalesReceipt />} />
        <Route path="/orders/pay/:id" element={<OrderPayments />} />
        <Route path="/payments/receipt/:id" element={<PaymentReceipt />} />
        <Route element={<AdminOnly />}>
          <Route path="/Dashboard" element={<Dashboard />} />
          <Route path="/viewProducts" element={<ProductList />} />
          <Route path="/viewCustomers" element={<ViewCustomers />} />
          <Route path="/staff" element={<StaffList />} />
          <Route path="/addProducts" element={<AddProduct />} />
          <Route path="/addCustomers" element={<AddCustomer />} />
          <Route path="/customerDetails/:accNo" element={<Unavailable title="Customer details" />} />
          <Route path="/purchaseHistory/:accNo" element={<Unavailable title="Purchase history" />} />
          <Route path="/admin/payments" element={<PaymentReview />} />
          <Route path="/admin/credit-settings" element={<CreditSettings />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to={homeOrLogin} replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <SessionProvider>
        <AppRoutes />
      </SessionProvider>
    </BrowserRouter>
  );
}
