
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/lib/cart-context";
import {
  getProducts,
  type Product,
} from "@/lib/supabase/product";

export default function WishlistPage() {
  const { wishlist, removeFromWishlist } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadProducts() {
      try {
        setLoading(true);
        setError("");

        const data = await getProducts();
        setProducts(data);
      } catch {
        setError("Unable to load wishlist products. Please try again.");
      } finally {
        setLoading(false);
      }
    }

    loadProducts();
  }, []);

  const wishlistProducts = products.filter((product) =>
    wishlist.includes(product.id)
  );

  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#252525]">

      {/* Header */}
      <header className="flex items-center justify-between border-b border-[#e9e1d5] px-6 py-6">
        <Link
          href="/"
          className="font-serif text-xl font-bold tracking-wider"
        >
          THE ROYAL WARDROBE
        </Link>

        <nav className="flex items-center gap-6 text-xs tracking-widest">
          <Link href="/">STORE</Link>
          <Link href="/cart">BAG</Link>
          <Link href="/wishlist">WISHLIST</Link>
        </nav>
      </header>

      {/* Wishlist Heading */}
      <section className="mx-auto max-w-7xl px-6 py-16">

        <div className="mb-12 text-center">
          <p className="text-xs tracking-[.4em] text-[#b18b50]">
            YOUR PERSONAL COLLECTION
          </p>

          <h1 className="mt-4 font-serif text-5xl">
            My Wishlist
          </h1>

          <p className="mt-4 text-sm text-gray-500">
            Your favourite pieces, all in one place.
          </p>
        </div>

        {/* Loading */}
        {loading ? (
          <div className="py-20 text-center text-sm text-gray-500">
            Loading your wishlist...
          </div>
        ) : error ? (
          <div className="py-20 text-center">
            <p className="text-red-600">{error}</p>
          </div>
        ) : wishlistProducts.length === 0 ? (

          /* Empty Wishlist */
          <div className="py-20 text-center">
            <p className="font-serif text-3xl">
              Your wishlist is empty.
            </p>

            <p className="mt-4 text-sm text-gray-500">
              Discover something special from our collection.
            </p>

            <Link
              href="/"
              className="mt-8 inline-block bg-[#252525] px-10 py-4 text-xs tracking-widest text-white transition hover:bg-[#b18b50]"
            >
              EXPLORE COLLECTION
            </Link>
          </div>
        ) : (

          /* Wishlist Products */
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-3">

            {wishlistProducts.map((product) => (
              <div key={product.id} className="group">
                <Link href={`/products/${product.id}`}>
                  <div className="overflow-hidden bg-[#eee9e1]">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="h-[420px] w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </div>
                </Link>

                <div className="mt-5">
                  <p className="text-xs tracking-widest text-[#b18b50]">
                    {product.label}
                  </p>

                  <Link href={`/products/${product.id}`}>
                    <h2 className="mt-2 font-serif text-2xl">
                      {product.name}
                    </h2>
                  </Link>

                  <p className="mt-3 font-medium">
                    ₹{Number(product.price).toLocaleString("en-IN")}
                  </p>

                  <div className="mt-5 flex gap-3">
                    <Link
                      href={`/products/${product.id}`}
                      className="flex-1 bg-[#252525] py-4 text-center text-xs tracking-widest text-white transition hover:bg-[#b18b50]"
                    >
                      VIEW PRODUCT
                    </Link>

                    <button
                      onClick={() => removeFromWishlist(product.id)}
                      className="border border-[#252525] px-5 text-xs transition hover:bg-[#252525] hover:text-white"
                    >
                      REMOVE
                    </button>
                  </div>
                </div>
              </div>
            ))}

          </div>
        )}

      </section>

      {/* Footer */}
      <footer className="border-t border-[#e9e1d5] px-6 py-10 text-center">
        <p className="font-serif text-xl tracking-widest">
          THE ROYAL WARDROBE
        </p>

        <p className="mt-3 text-xs tracking-widest text-gray-500">
          WHERE FASHION MEETS ROYALTY
        </p>
      </footer>

    </main>
  );
}
