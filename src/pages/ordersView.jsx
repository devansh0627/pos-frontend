import { useState } from "react";
import { Link } from "react-router-dom";
import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";

export default function ViewOrders() {
  const [filter, setFilter] = useState("");
  return (
    <section>
      <h1 className="mb-4 text-2xl font-bold">View Orders</h1>
      <label className="mb-4 block">
        Payment status
        <select value={filter} onChange={(event) => setFilter(event.target.value)} className="ml-2 rounded border p-2">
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
        <div className="overflow-x-auto rounded-lg bg-white shadow">
          <table className="w-full text-left">
            <thead className="bg-gray-100">
              <tr>
                <th scope="col" className="p-3">Order ID</th>
                <th scope="col" className="p-3">Created</th>
                <th scope="col" className="p-3">Customer</th>
                <th scope="col" className="p-3">Order status</th>
                <th scope="col" className="p-3">Payment status</th>
                <th scope="col" className="p-3">Sale receipt</th>
                <th scope="col" className="p-3">Credit balance and payments</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {orders.items.map((order) => (
                <tr key={order.id}>
                  <td className="p-3">{order.id}</td>
                  <td className="p-3">{order.createdAt?.replace("T", " ") ?? "Not recorded"}</td>
                  <td className="p-3">{order.customer?.name ?? "Not recorded"}</td>
                  <td className="p-3">{order.orderStatus ?? "Not recorded"}</td>
                  <td className="p-3">{order.paymentStatus ?? "Not recorded"}</td>
                  <td className="p-3">
                    {order.receiptAvailable === true && (
                      <Link className="underline" to={`/orders/receipt/${order.id}`}>View sale receipt</Link>
                    )}
                  </td>
                  <td className="p-3">
                    {order.paymentMethod === "CREDIT" && (
                      <>
                        <p>Due {order.dueDate}</p>
                        <Link className="underline" to={`/orders/pay/${order.id}`}>View balance and payments</Link>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
