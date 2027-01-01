import { useState } from "react";
import { Link } from "react-router-dom";
import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";

export default function ViewOrders() {
  const [filter, setFilter] = useState("");
  return (
    <section className="pos-page">
      <h1 className="pos-title">View Orders</h1>
      <label className="pos-label mb-4 w-full max-w-52">
        Payment status
        <select value={filter} onChange={(event) => setFilter(event.target.value)} className="pos-input mt-1">
          <option value="">All</option>
          <option value="PAID">Paid</option>
          <option value="UNPAID">Unpaid</option>
        </select>
      </label>
      <OrderResults key={filter} filter={filter} />
    </section>
  );
}

function OrderResults({ filter }) {
  const orders = useApiList(filter ? `/getOrders?payment=${filter}` : "/getOrders");

  return (
    <>
      <ListFeedback result={orders} label="orders" />
      {orders.items.length > 0 && (
        <>
          <p id="orders-scroll-hint" className="pos-muted mb-2 text-sm md:hidden">Scroll across to see payment details and receipt links.</p>
          <div className="pos-surface pos-scroll overflow-x-auto" tabIndex={0} role="region" aria-label="Orders table" aria-describedby="orders-scroll-hint">
            <table className="pos-table min-w-180">
              <thead>
                <tr>
                  <th scope="col" className="whitespace-nowrap">Order ID</th>
                  <th scope="col" className="min-w-28">Created</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Order status</th>
                  <th scope="col">Payment status</th>
                  <th scope="col">Sale receipt</th>
                  <th scope="col">Credit balance and payments</th>
                </tr>
              </thead>
              <tbody className="pos-rows">
                {orders.items.map((order) => (
                  <tr key={order.id}>
                    <td className="pos-numeric font-semibold">{order.id}</td>
                    <td className="pos-numeric">{order.createdAt?.replace("T", " ") ?? "Not recorded"}</td>
                    <td className="font-semibold wrap-anywhere">{order.customer?.name ?? "Not recorded"}</td>
                    <td>{order.orderStatus ?? "Not recorded"}</td>
                    <td>{order.paymentStatus ?? "Not recorded"}</td>
                    <td>
                      {order.receiptAvailable === true && (
                        <Link className="pos-link" to={`/orders/receipt/${order.id}`}>View sale receipt</Link>
                      )}
                    </td>
                    <td>
                      {order.paymentMethod === "CREDIT" && (
                        <>
                          <p>Due {order.dueDate}</p>
                          <Link className="pos-link" to={`/orders/pay/${order.id}`}>View balance and payments</Link>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}
