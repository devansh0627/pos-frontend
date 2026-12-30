import { Link } from "react-router-dom";
import { useApiList } from "../api/useApiList";
import ListFeedback from "../component/ListFeedback";

export default function ViewOrders() {
  const orders = useApiList("/getOrders");

  return (
    <section>
      <h1 className="mb-4 text-2xl font-bold">View Orders</h1>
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
                <th scope="col" className="p-3">Receipt</th>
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
                      <Link className="underline" to={`/orders/receipt/${order.id}`}>Reprint</Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
