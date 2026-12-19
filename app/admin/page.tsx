
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type AdminOrder = {
  id: string;
  created_at: string;
  customer_name: string | null;
  customer_email: string | null;
  phone: string;
  city: string;
  state: string;
  total: number;
  payment_status: string;
  order_status: string;
};

const orderStatuses = [
  "placed",
  "confirmed",
  "processing",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const paymentStatuses = [
  "pending",
  "paid",
  "failed",
  "refunded",
];

export default function AdminPage() {
  const router = useRouter();
  const supabase = createClient();

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function loadOrders() {
    setLoading(true);
    setError("");

    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      router.replace("/admin/login");
      return;
    }

    const { data: isAdmin, error: adminError } =
      await supabase.rpc("is_admin");

    if (adminError || !isAdmin) {
      router.replace("/admin/login");
      return;
    }

    const { data, error: ordersError } =
      await supabase.rpc("get_admin_orders");

    if (ordersError) {
      setError(ordersError.message);
      setLoading(false);
      return;
    }

    setOrders((data || []) as AdminOrder[]);
    setLoading(false);
  }

  useEffect(() => {
    loadOrders();
  }, []);

  function updateOrder(
    id: string,
    field: "order_status" | "payment_status",
    value: string
  ) {
    setOrders((current) =>
      current.map((order) =>
        order.id === id ? { ...order, [field]: value } : order
      )
    );
  }

  async function saveOrder(order: AdminOrder) {
    setSavingId(order.id);
    setError("");
    setMessage("");

    const { error: updateError } = await supabase.rpc(
      "update_admin_order",
      {
        p_order_id: order.id,
        p_order_status: order.order_status,
        p_payment_status: order.payment_status,
      }
    );

    if (updateError) {
      setError(updateError.message);
    } else {
      setMessage("Order updated successfully.");
      await loadOrders();
    }

    setSavingId(null);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#f8f5ef]">
      <header className="bg-[#25221d] text-white px-6 py-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div>
            <p className="text-xs tracking-[0.3em] text-[#c9a96e]">
              THE ROYAL WARDROBE
            </p>
            <h1 className="text-2xl font-serif mt-2">
              Admin Dashboard
            </h1>
          </div>

          <button
            onClick={handleLogout}
            className="border border-white/40 px-5 py-2 text-sm hover:bg-white hover:text-black transition"
          >
            LOGOUT
          </button>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-5 py-10">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-5 mb-8">
          <div>
            <h2 className="text-2xl font-serif text-[#25221d]">
              Order Management
            </h2>
            <p className="text-sm text-gray-500 mt-2">
              View and manage customer orders.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => router.push("/admin/products")}
              className="bg-[#25221d] text-white px-5 py-3 text-sm tracking-wider hover:bg-[#a88750] transition"
            >
              MANAGE PRODUCTS
            </button>

            <button
              onClick={loadOrders}
              className="border border-[#a88750] text-[#806438] px-5 py-3 text-sm hover:bg-[#a88750] hover:text-white transition"
            >
              REFRESH ORDERS
            </button>
          </div>
        </div>

        {message && (
          <p className="bg-green-50 text-green-700 p-4 mb-5 text-sm">
            {message}
          </p>
        )}

        {error && (
          <p className="bg-red-50 text-red-700 p-4 mb-5 text-sm">
            {error}
          </p>
        )}

        {loading ? (
          <div className="bg-white p-10 text-center text-gray-500">
            Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white p-10 text-center">
            <h3 className="text-xl font-serif">No orders yet</h3>
            <p className="text-gray-500 text-sm mt-2">
              Customer orders will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-white border border-[#e8dfd0] p-6 md:p-8"
              >
                <div className="flex flex-col md:flex-row justify-between gap-4 border-b pb-5 mb-5">
                  <div>
                    <p className="text-xs text-gray-400 tracking-widest">
                      ORDER ID
                    </p>
                    <p className="text-sm font-mono mt-2 break-all">
                      {order.id}
                    </p>
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(order.created_at).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-400">ORDER TOTAL</p>
                    <p className="text-2xl font-serif mt-2">
                      ₹{Number(order.total).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6 mb-7">
                  <div>
                    <h3 className="font-medium mb-3">
                      Customer Details
                    </h3>
                    <p className="text-sm text-gray-600">
                      {order.customer_name || "Guest Customer"}
                    </p>
                    <p className="text-sm text-gray-600">
                      {order.customer_email || "No email provided"}
                    </p>
                    <p className="text-sm text-gray-600">
                      {order.phone}
                    </p>
                    <p className="text-sm text-gray-600">
                      {order.city}, {order.state}
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm mb-2">
                        Order Status
                      </label>
                      <select
                        value={order.order_status}
                        onChange={(e) =>
                          updateOrder(
                            order.id,
                            "order_status",
                            e.target.value
                          )
                        }
                        className="w-full border border-gray-300 p-3 text-sm"
                      >
                        {orderStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status.replaceAll("_", " ").toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm mb-2">
                        Payment Status
                      </label>
                      <select
                        value={order.payment_status}
                        onChange={(e) =>
                          updateOrder(
                            order.id,
                            "payment_status",
                            e.target.value
                          )
                        }
                        className="w-full border border-gray-300 p-3 text-sm"
                      >
                        {paymentStatuses.map((status) => (
                          <option key={status} value={status}>
                            {status.toUpperCase()}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => saveOrder(order)}
                  disabled={savingId === order.id}
                  className="bg-[#25221d] text-white px-7 py-3 text-sm tracking-widest hover:bg-[#a88750] transition disabled:opacity-50"
                >
                  {savingId === order.id
                    ? "SAVING..."
                    : "SAVE CHANGES"}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
