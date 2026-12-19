
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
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
  full_name: string | null;
  email: string | null;
  phone: string;
  address: string;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  subtotal: number;
  shipping: number;
  total: number;
  payment_status: string;
  order_status: string;
  items: OrderItem[];
};

const trackingStages = [
  { status: "placed", label: "Order Placed", description: "Your order has been received." },
  { status: "confirmed", label: "Order Confirmed", description: "Your order has been confirmed." },
  { status: "processing", label: "Processing", description: "Your order is being prepared." },
  { status: "shipped", label: "Shipped", description: "Your order has been dispatched." },
  { status: "out_for_delivery", label: "Out for Delivery", description: "Your order is on its way to you." },
  { status: "delivered", label: "Delivered", description: "Your order has been delivered." },
];

export default function OrderDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();

  const orderId = params.id as string;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchOrder() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        router.replace("/login");
        return;
      }

      const { data, error: orderError } = await supabase.rpc(
        "get_my_order",
        { p_order_id: orderId }
      );

      if (orderError) {
        setError(orderError.message);
      } else if (!data || data.length === 0) {
        setError("Order not found or you do not have permission to view it.");
      } else {
        setOrder(data[0] as Order);
      }

      setLoading(false);
    }

    if (orderId) {
      fetchOrder();
    }
  }, [orderId, supabase, router]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#faf8f4]">
        <p className="text-sm tracking-widest text-gray-500">
          LOADING ORDER DETAILS...
        </p>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#faf8f4] px-6 text-center">
        <h1 className="font-serif text-3xl">Unable to Find Order</h1>
        <p className="mt-4 max-w-lg text-sm text-gray-500">
          {error || "Something went wrong while loading this order."}
        </p>
        <Link
          href="/orders"
          className="mt-8 bg-[#252525] px-8 py-4 text-xs tracking-widest text-white hover:bg-[#8a6d3b]"
        >
          BACK TO MY ORDERS
        </Link>
      </main>
    );
  }

  const formattedDate = new Date(order.created_at).toLocaleString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const currentStage = trackingStages.findIndex(
    (stage) => stage.status === order.order_status
  );

  const isCancelled = order.order_status === "cancelled";

  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#252525]">
      <header className="flex items-center justify-between border-b border-[#e9e1d5] px-6 py-6">
        <Link href="/" className="font-serif text-xl font-bold">
          THE ROYAL WARDROBE
        </Link>
        <Link href="/profile" className="text-xs tracking-widest hover:text-[#a58b5c]">
          MY ACCOUNT
        </Link>
      </header>

      <section className="mx-auto max-w-5xl px-6 py-14">
        <Link
          href="/orders"
          className="text-xs tracking-widest text-[#8a6d3b] hover:underline"
        >
          ← BACK TO MY ORDERS
        </Link>

        <div className="mt-8">
          <p className="text-xs tracking-[0.3em] text-[#a58b5c]">
            THE ROYAL WARDROBE
          </p>
          <h1 className="mt-3 font-serif text-4xl">Order Details</h1>
          <p className="mt-3 text-sm text-gray-500">
            Order placed on {formattedDate}
          </p>
        </div>

        {/* ORDER TRACKING */}
        <div className="mt-10 bg-white p-6 shadow-sm md:p-8">
          <h2 className="font-serif text-2xl">Track Your Order</h2>
          <p className="mt-2 text-sm text-gray-500">
            Follow the progress of your purchase.
          </p>

          {isCancelled ? (
            <div className="mt-8 border border-red-200 bg-red-50 p-5">
              <p className="font-medium text-red-700">Order Cancelled</p>
              <p className="mt-2 text-sm text-red-600">
                This order has been cancelled.
              </p>
            </div>
          ) : (
            <div className="mt-8">
              {trackingStages.map((stage, index) => {
                const completed = index <= currentStage;
                const current = index === currentStage;

                return (
                  <div key={stage.status} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 text-sm font-medium ${
                          completed
                            ? "border-[#a58b5c] bg-[#a58b5c] text-white"
                            : "border-[#ddd5c9] bg-white text-gray-400"
                        }`}
                      >
                        {completed ? "✓" : index + 1}
                      </div>

                      {index !== trackingStages.length - 1 && (
                        <div
                          className={`my-1 min-h-10 w-0.5 ${
                            index < currentStage
                              ? "bg-[#a58b5c]"
                              : "bg-[#e9e1d5]"
                          }`}
                        />
                      )}
                    </div>

                    <div className="pb-8">
                      <p
                        className={`text-sm font-medium ${
                          completed ? "text-[#8a6d3b]" : "text-gray-400"
                        }`}
                      >
                        {stage.label}
                        {current && (
                          <span className="ml-2 text-[10px] tracking-widest">
                            CURRENT STATUS
                          </span>
                        )}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {stage.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-2 border-t border-[#e9e1d5] pt-5 text-sm">
            <span className="text-gray-500">Current Order Status: </span>
            <span className="font-medium text-[#8a6d3b]">
              {order.order_status.replaceAll("_", " ").toUpperCase()}
            </span>
          </div>
        </div>

        {/* ORDER SUMMARY */}
        <div className="mt-8 bg-white p-6 shadow-sm md:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-[#e9e1d5] pb-6 md:flex-row">
            <div>
              <p className="text-xs tracking-widest text-gray-400">ORDER ID</p>
              <p className="mt-2 break-all text-sm font-medium">{order.id}</p>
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

          <h2 className="mt-8 font-serif text-2xl">Items Ordered</h2>

          <div className="mt-6 divide-y divide-[#e9e1d5]">
            {order.items.map((item, index) => (
              <div
                key={`${item.product_id}-${item.size}-${index}`}
                className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="font-serif text-lg">{item.product_name}</p>
                  <p className="mt-2 text-xs text-gray-500">
                    Product ID: {item.product_id}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Size: {item.size} · Quantity: {item.quantity}
                  </p>
                  <p className="mt-1 text-xs text-gray-500">
                    Unit Price: ₹{Number(item.unit_price).toLocaleString("en-IN")}
                  </p>
                </div>
                <p className="font-medium">
                  ₹{(
                    Number(item.unit_price) * item.quantity
                  ).toLocaleString("en-IN")}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-6 space-y-4 border-t border-[#e9e1d5] pt-6">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Subtotal</span>
              <span>₹{Number(order.subtotal).toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Shipping</span>
              <span>
                {Number(order.shipping) === 0
                  ? "FREE"
                  : `₹${Number(order.shipping).toLocaleString("en-IN")}`}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#e9e1d5] pt-5">
              <span className="font-medium">Order Total</span>
              <span className="text-lg font-semibold">
                ₹{Number(order.total).toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        {/* CUSTOMER AND DELIVERY DETAILS */}
        <div className="mt-8 grid gap-7 md:grid-cols-2">
          <div className="bg-white p-6 shadow-sm">
            <h2 className="font-serif text-2xl">Customer Information</h2>
            <div className="mt-5 space-y-3 text-sm">
              <p><span className="text-gray-500">Name:</span> {order.full_name || "Not provided"}</p>
              <p><span className="text-gray-500">Email:</span> {order.email || "Not provided"}</p>
              <p><span className="text-gray-500">Phone:</span> {order.phone}</p>
            </div>
          </div>

          <div className="bg-white p-6 shadow-sm">
            <h2 className="font-serif text-2xl">Delivery Address</h2>
            <div className="mt-5 space-y-2 text-sm leading-6 text-gray-600">
              <p>{order.address}</p>
              {order.landmark && <p>{order.landmark}</p>}
              <p>{order.city}, {order.state}</p>
              <p>PIN: {order.pincode}</p>
            </div>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-4">
          <button
            onClick={() => window.print()}
            className="border border-[#252525] px-7 py-4 text-xs tracking-widest hover:bg-[#252525] hover:text-white"
          >
            PRINT ORDER
          </button>

          <Link
            href="/orders"
            className="bg-[#252525] px-7 py-4 text-xs tracking-widest text-white hover:bg-[#8a6d3b]"
          >
            MY ORDERS
          </Link>
        </div>

        <p className="mt-6 text-xs text-gray-400">
          Payment is currently pending. This page displays your order record;
          it does not confirm that payment has been received.
        </p>
      </section>
    </main>
  );
}
