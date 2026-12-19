
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import {
  getProducts,
  type Product,
} from "@/lib/supabase/product";
import { createClient } from "@/lib/supabase/client";

type ConfirmedItem = {
  productId: string;
  size: string;
  quantity: number;
  productName: string;
  price: number;
  image: string;
};

type ConfirmedDetails = {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  landmark: string;
  city: string;
  state: string;
  pincode: string;
  items: ConfirmedItem[];
  subtotal: number;
  shipping: number;
  total: number;
};

export default function CheckoutPage() {
  const { items, removeFromCart } = useCart();
  const supabase = createClient();

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productError, setProductError] = useState("");

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    address: "",
    landmark: "",
    city: "",
    state: "",
    pincode: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [confirmedDetails, setConfirmedDetails] =
    useState<ConfirmedDetails | null>(null);

  // Load products from Supabase.
  useEffect(() => {
    async function loadProducts() {
      try {
        setProductsLoading(true);
        setProductError("");

        const data = await getProducts();
        setProducts(data);
      } catch {
        setProductError("Unable to load products. Please refresh the page.");
      } finally {
        setProductsLoading(false);
      }
    }

    loadProducts();
  }, []);

  const subtotal = items.reduce((total, item) => {
    const product = products.find(
      (p) => p.id === item.productId
    );

    return total + (Number(product?.price) || 0) * item.quantity;
  }, 0);

  const shipping = subtotal >= 5000 ? 0 : 150;
  const total = subtotal + shipping;

  const hasUnavailableProducts = items.some((item) => {
    const product = products.find(
      (p) => p.id === item.productId
    );

    return (
      !product ||
      !product.active ||
      !product.sizes.includes(item.size)
    );
  });

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    setForm((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      if (items.length === 0) {
        throw new Error("Your shopping bag is empty.");
      }

      if (!/^[6-9]\d{9}$/.test(form.phone)) {
        throw new Error(
          "Please enter a valid 10-digit Indian mobile number."
        );
      }

      if (!/^\d{6}$/.test(form.pincode)) {
        throw new Error(
          "Please enter a valid 6-digit PIN code."
        );
      }

      // Fetch the latest catalogue before submitting.
      const latestProducts = await getProducts();
      setProducts(latestProducts);

      const confirmedItems: ConfirmedItem[] = items.map((item) => {
        const product = latestProducts.find(
          (p) => p.id === item.productId
        );

        if (!product || !product.active) {
          throw new Error(
            "One of your products is unavailable. Please update your bag."
          );
        }

        if (!product.sizes.includes(item.size)) {
          throw new Error(
            `${product.name} is no longer available in size ${item.size}. Please update your bag.`
          );
        }

        return {
          productId: item.productId,
          size: item.size,
          quantity: item.quantity,
          productName: product.name,
          price: Number(product.price),
          image: product.image,
        };
      });

      const latestSubtotal = confirmedItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
      );

      const latestShipping = latestSubtotal >= 5000 ? 0 : 150;
      const latestTotal = latestSubtotal + latestShipping;

      const { data, error: orderError } = await supabase.rpc(
        "create_customer_order",
        {
          p_full_name: form.fullName.trim(),
          p_email: form.email.trim(),
          p_phone: form.phone,
          p_address: form.address.trim(),
          p_landmark: form.landmark.trim(),
          p_city: form.city.trim(),
          p_state: form.state.trim(),
          p_pincode: form.pincode,
          p_items: items.map((item) => ({
            productId: item.productId,
            size: item.size,
            quantity: item.quantity,
          })),
        }
      );

      if (orderError) {
        throw new Error(orderError.message);
      }

      if (!data) {
        throw new Error("Order could not be created.");
      }

      setConfirmedDetails({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        address: form.address,
        landmark: form.landmark,
        city: form.city,
        state: form.state,
        pincode: form.pincode,
        items: confirmedItems,
        subtotal: latestSubtotal,
        shipping: latestShipping,
        total: latestTotal,
      });

      // Clear the cart only after successful order creation.
      items.forEach((item) => {
        removeFromCart(item.productId, item.size);
      });

      setOrderId(data as string);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "mt-2 w-full border border-[#e5ded2] bg-white px-4 py-3 text-sm outline-none transition focus:border-[#a58b5c]";

  // ORDER CONFIRMATION
  if (orderId && confirmedDetails) {
    return (
      <main className="min-h-screen bg-[#faf8f4] px-5 py-12 text-[#252525]">
        <div className="mx-auto max-w-3xl">
          <div className="bg-white p-7 shadow-sm md:p-12">

            <div className="text-center">
              <p className="text-xs tracking-[0.3em] text-[#a58b5c]">
                THE ROYAL WARDROBE
              </p>

              <div className="mx-auto mt-8 flex h-16 w-16 items-center justify-center rounded-full border border-[#a58b5c] text-3xl text-[#a58b5c]">
                ✓
              </div>

              <h1 className="mt-6 font-serif text-3xl md:text-4xl">
                Thank You for Your Order!
              </h1>

              <p className="mt-4 text-sm text-gray-500">
                Your order has been successfully recorded.
                Thank you for choosing The Royal Wardrobe.
              </p>
            </div>

            <div className="mt-10 border-y border-[#e9e1d5] py-6 text-center">
              <p className="text-xs tracking-[0.2em] text-gray-400">
                YOUR ORDER ID
              </p>

              <p className="mt-3 break-all text-sm font-semibold">
                {orderId}
              </p>
            </div>

            <div className="mt-8 flex flex-col gap-3 border border-[#e9e1d5] bg-[#faf8f4] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium">Order Status</p>
                <p className="mt-1 text-xs text-gray-500">
                  Your order has been placed.
                </p>
              </div>

              <span className="w-fit bg-[#eee7d9] px-4 py-2 text-xs font-medium tracking-widest text-[#8a6d3b]">
                PLACED
              </span>
            </div>

            <section className="mt-10">
              <h2 className="font-serif text-2xl">Customer Details</h2>

              <div className="mt-5 grid gap-5 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs tracking-widest text-gray-400">
                    FULL NAME
                  </p>
                  <p className="mt-2">{confirmedDetails.fullName}</p>
                </div>

                <div>
                  <p className="text-xs tracking-widest text-gray-400">
                    EMAIL ADDRESS
                  </p>
                  <p className="mt-2 break-all">
                    {confirmedDetails.email}
                  </p>
                </div>

                <div>
                  <p className="text-xs tracking-widest text-gray-400">
                    MOBILE NUMBER
                  </p>
                  <p className="mt-2">{confirmedDetails.phone}</p>
                </div>
              </div>
            </section>

            <div className="my-9 border-t border-[#e9e1d5]" />

            <section>
              <h2 className="font-serif text-2xl">Delivery Address</h2>

              <div className="mt-5 text-sm leading-7 text-gray-600">
                <p>{confirmedDetails.fullName}</p>
                <p>{confirmedDetails.address}</p>

                {confirmedDetails.landmark && (
                  <p>Landmark: {confirmedDetails.landmark}</p>
                )}

                <p>
                  {confirmedDetails.city}, {confirmedDetails.state} -{" "}
                  {confirmedDetails.pincode}
                </p>

                <p>Phone: {confirmedDetails.phone}</p>
              </div>
            </section>

            <div className="my-9 border-t border-[#e9e1d5]" />

            <section>
              <h2 className="font-serif text-2xl">Items Ordered</h2>

              <div className="mt-6 space-y-6">
                {confirmedDetails.items.map((item) => (
                  <div
                    key={`${item.productId}-${item.size}`}
                    className="flex gap-4"
                  >
                    {item.image && (
                      <img
                        src={item.image}
                        alt={item.productName}
                        className="h-24 w-20 bg-[#e9e1d5] object-cover"
                      />
                    )}

                    <div className="flex-1">
                      <p className="font-serif text-base">
                        {item.productName}
                      </p>

                      <p className="mt-2 text-xs text-gray-500">
                        Size: {item.size}
                      </p>

                      <p className="mt-1 text-xs text-gray-500">
                        Quantity: {item.quantity}
                      </p>

                      <p className="mt-3 text-sm font-medium">
                        ₹{(
                          item.price * item.quantity
                        ).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <div className="my-9 border-t border-[#e9e1d5]" />

            <section>
              <h2 className="font-serif text-2xl">Payment Summary</h2>

              <div className="mt-6 space-y-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Subtotal</span>
                  <span>
                    ₹{confirmedDetails.subtotal.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="flex justify-between">
                  <span className="text-gray-500">Shipping</span>
                  <span>
                    {confirmedDetails.shipping === 0
                      ? "FREE"
                      : `₹${confirmedDetails.shipping.toLocaleString("en-IN")}`}
                  </span>
                </div>

                <div className="border-t border-[#e9e1d5] pt-5">
                  <div className="flex justify-between text-base font-semibold">
                    <span>Total Amount</span>
                    <span>
                      ₹{confirmedDetails.total.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-7 border border-amber-200 bg-amber-50 p-5">
                <p className="text-sm font-semibold text-amber-800">
                  Payment Status: Pending
                </p>

                <p className="mt-2 text-xs leading-6 text-amber-700">
                  Your order has been recorded, but payment has not
                  been received. Online payment and cash-on-delivery
                  processing have not yet been activated.
                </p>
              </div>
            </section>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/"
                className="flex-1 bg-[#252525] px-6 py-4 text-center text-xs tracking-widest text-white transition hover:bg-[#8a6d3b]"
              >
                CONTINUE SHOPPING
              </Link>

              <button
                type="button"
                onClick={() => window.print()}
                className="flex-1 border border-[#252525] px-6 py-4 text-xs tracking-widest transition hover:bg-[#faf8f4]"
              >
                PRINT ORDER DETAILS
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-xs tracking-widest text-gray-400">
            WHERE FASHION MEETS ROYALTY
          </p>
        </div>
      </main>
    );
  }

  // EMPTY CART
  if (items.length === 0) {
    return (
      <main className="min-h-screen bg-[#faf8f4] px-6 py-24 text-center">
        <h1 className="font-serif text-3xl">
          Your shopping bag is empty
        </h1>

        <Link
          href="/"
          className="mt-8 inline-block bg-[#252525] px-8 py-4 text-xs tracking-widest text-white"
        >
          EXPLORE COLLECTION
        </Link>
      </main>
    );
  }

  // CHECKOUT
  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#252525]">
      <header className="flex items-center justify-between border-b border-[#e9e1d5] px-6 py-6">
        <Link href="/" className="font-serif text-xl font-bold">
          THE ROYAL WARDROBE
        </Link>

        <Link
          href="/cart"
          className="text-xs tracking-widest hover:text-[#a58b5c]"
        >
          BACK TO BAG
        </Link>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-14">
        <div className="mb-12">
          <p className="text-xs tracking-[0.3em] text-[#a58b5c]">
            THE ROYAL WARDROBE
          </p>

          <h1 className="mt-3 font-serif text-4xl">Checkout</h1>

          <p className="mt-3 text-sm text-gray-500">
            Complete your details to place your order.
          </p>
        </div>

        {productsLoading ? (
          <div className="bg-white p-10 text-center text-sm text-gray-500">
            Loading checkout products...
          </div>
        ) : productError ? (
          <div className="bg-white p-10 text-center text-sm text-red-600">
            {productError}
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid gap-12 lg:grid-cols-[1fr_380px]"
          >
            <div className="space-y-10">

              {/* CONTACT INFORMATION */}
              <section className="bg-white p-7 md:p-9">
                <h2 className="font-serif text-2xl">
                  Contact Information
                </h2>

                <div className="mt-7 grid gap-6 md:grid-cols-2">
                  <label className="text-xs tracking-widest">
                    FULL NAME
                    <input
                      required
                      name="fullName"
                      value={form.fullName}
                      onChange={handleChange}
                      placeholder="Your full name"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-xs tracking-widest">
                    EMAIL ADDRESS
                    <input
                      required
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="you@example.com"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-xs tracking-widest md:col-span-2">
                    MOBILE NUMBER
                    <input
                      required
                      type="tel"
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      maxLength={10}
                      inputMode="numeric"
                      placeholder="10-digit mobile number"
                      className={inputClass}
                    />
                  </label>
                </div>
              </section>

              {/* SHIPPING ADDRESS */}
              <section className="bg-white p-7 md:p-9">
                <h2 className="font-serif text-2xl">
                  Shipping Address
                </h2>

                <div className="mt-7 grid gap-6 md:grid-cols-2">
                  <label className="text-xs tracking-widest md:col-span-2">
                    ADDRESS
                    <input
                      required
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      placeholder="House number, street and area"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-xs tracking-widest md:col-span-2">
                    LANDMARK (OPTIONAL)
                    <input
                      name="landmark"
                      value={form.landmark}
                      onChange={handleChange}
                      placeholder="Nearby landmark"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-xs tracking-widest">
                    CITY
                    <input
                      required
                      name="city"
                      value={form.city}
                      onChange={handleChange}
                      placeholder="City"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-xs tracking-widest">
                    STATE
                    <input
                      required
                      name="state"
                      value={form.state}
                      onChange={handleChange}
                      placeholder="State"
                      className={inputClass}
                    />
                  </label>

                  <label className="text-xs tracking-widest md:col-span-2">
                    PIN CODE
                    <input
                      required
                      name="pincode"
                      value={form.pincode}
                      onChange={handleChange}
                      maxLength={6}
                      inputMode="numeric"
                      placeholder="6-digit PIN code"
                      className={inputClass}
                    />
                  </label>
                </div>
              </section>

              {/* PAYMENT INFORMATION */}
              <section className="bg-white p-7 md:p-9">
                <h2 className="font-serif text-2xl">
                  Payment Method
                </h2>

                <div className="mt-6 border border-[#e5ded2] p-5">
                  <p className="text-sm font-medium">
                    Payment Pending
                  </p>

                  <p className="mt-2 text-xs text-gray-500">
                    Payment integration will be added separately.
                    No money will be charged through this form.
                  </p>
                </div>
              </section>
            </div>

            {/* ORDER SUMMARY */}
            <aside className="h-fit bg-white p-7 shadow-sm">
              <h2 className="font-serif text-2xl">Your Order</h2>

              <div className="mt-7 space-y-6">
                {items.map((item) => {
                  const product = products.find(
                    (p) => p.id === item.productId
                  );

                  if (!product) {
                    return (
                      <div
                        key={`${item.productId}-${item.size}`}
                        className="border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                      >
                        This product is unavailable. Please remove it
                        from your bag.
                      </div>
                    );
                  }

                  return (
                    <div
                      key={`${item.productId}-${item.size}`}
                      className="flex gap-4"
                    >
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-20 w-16 bg-[#e9e1d5] object-cover"
                      />

                      <div className="flex-1">
                        <p className="font-serif text-sm">
                          {product.name}
                        </p>

                        <p className="mt-1 text-xs text-gray-500">
                          Size: {item.size} · Qty: {item.quantity}
                        </p>

                        <p className="mt-2 text-sm">
                          ₹{(
                            Number(product.price) * item.quantity
                          ).toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="my-7 border-t border-[#e9e1d5]" />

              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>

              <div className="mt-4 flex justify-between text-sm">
                <span>Shipping</span>
                <span>
                  {shipping === 0
                    ? "FREE"
                    : `₹${shipping.toLocaleString("en-IN")}`}
                </span>
              </div>

              <div className="my-7 border-t border-[#e9e1d5]" />

              <div className="flex justify-between font-medium">
                <span>Total</span>
                <span>₹{total.toLocaleString("en-IN")}</span>
              </div>

              {hasUnavailableProducts && (
                <p className="mt-5 border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  One or more products or sizes are unavailable.
                  Please update your bag before placing the order.
                </p>
              )}

              {error && (
                <p className="mt-5 border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading || hasUnavailableProducts}
                className="mt-8 w-full bg-[#252525] py-4 text-xs tracking-widest text-white transition hover:bg-[#8a6d3b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? "PLACING ORDER..." : "PLACE ORDER"}
              </button>

              <p className="mt-4 text-center text-xs text-gray-400">
                Secure order submission
              </p>
            </aside>
          </form>
        )}
      </section>
    </main>
  );
}
