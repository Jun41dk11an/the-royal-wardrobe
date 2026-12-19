
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useCart } from "@/lib/cart-context";
import {
  getProducts,
  type Product,
} from "@/lib/supabase/product";

export default function CartPage() {
  const {
    items,
    removeFromCart,
    updateQuantity,
    cartCount,
  } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const data = await getProducts();

        if (isMounted) {
          setProducts(data);
        }
      } catch {
        if (isMounted) {
          setError("Unable to load product information. Please try again.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  const subtotal = items.reduce((total, item) => {
    const product = products.find(
      (p) => p.id === item.productId
    );

    return total + (product ? Number(product.price) * item.quantity : 0);
  }, 0);

  const hasMissingProducts = items.some(
    (item) => !products.some((p) => p.id === item.productId)
  );

  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#252525]">
      <header className="flex items-center justify-between border-b border-[#e9e1d5] px-6 py-6">
        <Link href="/" className="font-serif text-xl font-bold">
          THE ROYAL WARDROBE
        </Link>

        <Link href="/" className="text-xs tracking-widest">
          CONTINUE SHOPPING
        </Link>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <h1 className="font-serif text-4xl">
          Your Shopping Bag
        </h1>

        <p className="mt-3 text-sm text-gray-500">
          {cartCount} item(s) in your bag
        </p>

        {loading ? (
          <div className="py-24 text-center text-gray-500">
            Loading your shopping bag...
          </div>
        ) : error ? (
          <div className="py-24 text-center">
            <p className="text-red-700">{error}</p>
            <Link href="/" className="mt-6 inline-block underline">
              Return to store
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="py-24 text-center">
            <h2 className="font-serif text-2xl">
              Your bag is currently empty.
            </h2>

            <p className="mt-4 text-sm text-gray-500">
              Discover something special from our collection.
            </p>

            <Link
              href="/"
              className="mt-8 inline-block bg-[#252525] px-8 py-4 text-xs tracking-widest text-white transition hover:bg-[#8a6d3b]"
            >
              EXPLORE COLLECTION
            </Link>
          </div>
        ) : (
          <div className="mt-12 grid gap-12 lg:grid-cols-[1fr_350px]">
            <div className="space-y-8">
              {items.map((item) => {
                const product = products.find(
                  (p) => p.id === item.productId
                );

                if (!product) {
                  return (
                    <article
                      key={`${item.productId}-${item.size}`}
                      className="border-b border-[#e9e1d5] pb-8"
                    >
                      <p className="text-sm text-red-700">
                        This product is no longer available.
                      </p>

                      <button
                        onClick={() =>
                          removeFromCart(item.productId, item.size)
                        }
                        className="mt-3 text-xs underline"
                      >
                        REMOVE FROM BAG
                      </button>
                    </article>
                  );
                }

                return (
                  <article
                    key={`${item.productId}-${item.size}`}
                    className="flex gap-5 border-b border-[#e9e1d5] pb-8"
                  >
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-40 w-32 bg-[#e9e1d5] object-cover"
                    />

                    <div className="flex flex-1 flex-col">
                      <h2 className="font-serif text-xl">
                        {product.name}
                      </h2>

                      <p className="mt-2 text-sm text-gray-500">
                        Size: {item.size}
                      </p>

                      <p className="mt-2 text-sm">
                        ₹{Number(product.price).toLocaleString("en-IN")}
                      </p>

                      <div className="mt-auto flex flex-wrap items-center gap-4 pt-4">
                        <div className="flex items-center border border-gray-300">
                          <button
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.size,
                                item.quantity - 1
                              )
                            }
                            disabled={item.quantity <= 1}
                            className="px-3 py-2 disabled:opacity-30"
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>

                          <span className="px-3 text-sm">
                            {item.quantity}
                          </span>

                          <button
                            onClick={() =>
                              updateQuantity(
                                item.productId,
                                item.size,
                                item.quantity + 1
                              )
                            }
                            className="px-3 py-2"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>

                        <button
                          onClick={() =>
                            removeFromCart(item.productId, item.size)
                          }
                          className="text-xs text-red-700 underline"
                        >
                          REMOVE
                        </button>
                      </div>
                    </div>

                    <p className="text-sm font-medium">
                      ₹{(
                        Number(product.price) * item.quantity
                      ).toLocaleString("en-IN")}
                    </p>
                  </article>
                );
              })}
            </div>

            <aside className="h-fit border border-[#e9e1d5] bg-white p-7">
              <h2 className="font-serif text-2xl">
                Order Summary
              </h2>

              <div className="mt-8 flex justify-between text-sm">
                <span>Subtotal</span>
                <span>
                  ₹{subtotal.toLocaleString("en-IN")}
                </span>
              </div>

              <div className="mt-4 flex justify-between text-sm">
                <span>Shipping</span>
                <span>Calculated at checkout</span>
              </div>

              <div className="my-7 border-t border-[#e9e1d5]" />

              <div className="flex justify-between font-medium">
                <span>Total</span>
                <span>
                  ₹{subtotal.toLocaleString("en-IN")}
                </span>
              </div>

              <Link
                href="/checkout"
                onClick={(event) => {
                  if (hasMissingProducts) {
                    event.preventDefault();
                  }
                }}
                aria-disabled={hasMissingProducts}
                className={`mt-8 block w-full py-4 text-center text-xs tracking-widest text-white transition ${
                  hasMissingProducts
                    ? "cursor-not-allowed bg-gray-400"
                    : "bg-[#252525] hover:bg-[#8a6d3b]"
                }`}
              >
                PROCEED TO CHECKOUT
              </Link>

              <p className="mt-4 text-center text-xs text-gray-400">
                Secure checkout experience
              </p>
            </aside>
          </div>
        )}
      </section>
    </main>
  );
}
