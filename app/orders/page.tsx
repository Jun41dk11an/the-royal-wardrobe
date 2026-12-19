
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type OrderItem = {
  product_name: string;
  product_id: string;
  size: string;
  quantity: number;
  unit_price: number;
};

type Order = {
  id: string;
  created_at: string;
  total: number;
  payment_status: string;
  order_status: string;
  items: OrderItem[];
};

export default function OrdersPage() {
  const supabase = createClient();
  const router = useRouter();

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOrders() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data, error: ordersError } =
        await supabase.rpc("get_my_orders");

      if (ordersError) {
        setError(ordersError.message);
      } else {
        setOrders((data || []) as Order[]);
      }

      setLoading(false);
    }

    fetchOrders();
  }, [supabase, router]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f4]">
        <p className="text-sm tracking-widest text-gray-500">
          LOADING YOUR ORDERS...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#252525]">
      <header className="flex items-center justify-between border-b border-[#e9e1d5] px-6 py-6">
        <Link href="/" className="font-serif text-xl font-bold">
          THE ROYAL WARDROBE
        </Link>

        <Link
          href="/profile"
          className="text-xs tracking-widest hover:text-[#a58b5c]"
        >
          MY ACCOUNT
        </Link>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-14">
        <p className="text-xs tracking-[0.3em] text-[#a58b5c]">
          THE ROYAL WARDROBE
        </p>

        <h1 className="mt-3 font-serif text-4xl">
          My Orders
        </h1>

        <p className="mt-3 text-sm text-gray-500">
          View and track your previous purchases.
        </p>

        {error && (
          <div className="mt-8 border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            Unable to load orders: {error}
          </div>
        )}

        {!error && orders.length === 0 && (
          <div className="mt-12 bg-white px-6 py-16 text-center shadow-sm">
            <h2 className="font-serif text-2xl">
              No Orders Yet
            </h2>

            <p className="mt-3 text-sm text-gray-500">
              Your purchases will appear here once you place an order while logged in.
            </p>

            <Link
              href="/"
              className="mt-8 inline-block bg-[#252525] px-8 py-4 text-xs tracking-widest text-white hover:bg-[#8a6d3b]"
            >
              EXPLORE COLLECTION
            </Link>
          </div>
        )}

        {!error && orders.length > 0 && (
          <div className="mt-10 space-y-7">
            {orders.map((order) => (
              <article
                key={order.id}
                className="bg-white p-6 shadow-sm md:p-8"
              >
                <div className="flex flex-col justify-between gap-5 border-b border-[#e9e1d5] pb-6 md:flex-row">
                  <div>
                    <p className="text-xs tracking-widest text-gray-400">
                      ORDER ID
                    </p>

                    <p className="mt-2 break-all text-sm font-medium">
                      {order.id}
                    </p>

                    <p className="mt-3 text-xs text-gray-500">
                      Placed on{" "}
                      {new Date(order.created_at).toLocaleDateString(
                        "en-IN",
                        {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        }
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <span className="h-fit bg-[#eee7d9] px-4 py-2 text-xs tracking-widest text-[#8a6d3b]">
                      {order.order_status.toUpperCase()}
                    </span>

                    <span className="h-fit border border-[#e9e1d5] px-4 py-2 text-xs tracking-widest text-gray-600">
                      PAYMENT: {order.payment_status.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div className="mt-6 space-y-5">
                  {order.items.map((item, index) => (
                    <div
                      key={`${item.product_id}-${item.size}-${index}`}
                      className="flex items-center justify-between gap-4"
                    >
                      <div>
                        <p className="font-serif text-base">
                          {item.product_name}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Size: {item.size} · Quantity: {item.quantity}
                        </p>
                      </div>

                      <p className="whitespace-nowrap text-sm">
                        ₹{(
                          Number(item.unit_price) * item.quantity
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-7 flex justify-between border-t border-[#e9e1d5] pt-6">
                  <span className="text-sm text-gray-500">
                    Order Total
                  </span>

                  <span className="font-medium">
                    ₹{Number(order.total).toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="mt-6 flex justify-end">
                  <Link
                    href={`/orders/${order.id}`}
                    className="inline-block bg-[#252525] px-7 py-4 text-xs tracking-widest text-white transition hover:bg-[#8a6d3b]"
                  >
                    VIEW ORDER →
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
