
"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { getProducts, type Product } from "@/lib/supabase/product";
import { useCart } from "@/lib/cart-context";
import { createClient } from "@/lib/supabase/client";

export default function Home() {
  const { cartCount, wishlist } = useCart();

  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadProducts() {
      try {
        const data = await getProducts();
        if (isMounted) {
          setProducts(data);
          setProductsError("");
        }
      } catch (error) {
        if (isMounted) {
          setProductsError(
            error instanceof Error ? error.message : "Unable to load products."
          );
        }
      } finally {
        if (isMounted) setProductsLoading(false);
      }
    }

    loadProducts();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const supabase = createClient();

    async function checkUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      setIsLoggedIn(!!user);
      setAuthLoading(false);
    }

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session?.user);
      setAuthLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  const filteredProducts = products.filter((product) => {
    const matchesCategory =
      category === "All" || product.category === category;

    const searchTerm = search.trim().toLowerCase();

    const matchesSearch =
      searchTerm === "" ||
      product.name.toLowerCase().includes(searchTerm) ||
      product.category.toLowerCase().includes(searchTerm) ||
      product.description.toLowerCase().includes(searchTerm) ||
      product.label.toLowerCase().includes(searchTerm);

    return matchesCategory && matchesSearch;
  });

  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#252525]">
      {/* Announcement */}
      <div className="bg-[#252525] py-2 text-center text-xs tracking-widest text-white">
        DISCOVER YOUR ROYAL STYLE — NEW COLLECTION AVAILABLE
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-[#e9e1d5] bg-[#faf8f4]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link
            href="/"
            className="text-2xl font-serif font-bold tracking-wider"
          >
            THE ROYAL WARDROBE
          </Link>

          <nav className="hidden gap-8 text-xs tracking-widest md:flex">
            <Link href="/" className="hover:text-[#b18b50]">
              HOME
            </Link>

            <a href="#collection" className="hover:text-[#b18b50]">
              COLLECTION
            </a>

            <a href="#about" className="hover:text-[#b18b50]">
              ABOUT
            </a>

            <a href="#contact" className="hover:text-[#b18b50]">
              CONTACT
            </a>
          </nav>

          {/* Shopping and Account Actions */}
          <div className="flex items-center gap-5 text-xs tracking-wider">
            <Link
              href="/wishlist"
              className="transition hover:text-[#b18b50]"
            >
              ♡ WISHLIST ({wishlist.length})
            </Link>

            <Link
              href="/cart"
              className="transition hover:text-[#b18b50]"
            >
              BAG ({cartCount})
            </Link>

            {!authLoading && (
              <Link
                href={isLoggedIn ? "/profile" : "/login"}
                className="transition hover:text-[#b18b50]"
              >
                {isLoggedIn ? "ACCOUNT" : "LOGIN"}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section
        className="relative flex min-h-[620px] items-center bg-cover bg-center"
        style={{
          backgroundImage:
            "linear-gradient(90deg, rgba(0,0,0,.67), rgba(0,0,0,.08)), url('https://images.unsplash.com/photo-1483985988355-763728e1935b?w=1800')",
        }}
      >
        <div className="mx-auto w-full max-w-7xl px-8 py-28 text-white">
          <p className="mb-5 text-xs tracking-[.4em]">
            THE ART OF ELEGANCE
          </p>

          <h1 className="max-w-2xl font-serif text-5xl leading-tight md:text-7xl">
            Where Fashion Meets Royalty.
          </h1>

          <p className="mt-6 max-w-lg text-sm leading-7 text-white/80">
            Discover timeless designs, refined craftsmanship
            and a collection created for those who appreciate elegance.
          </p>

          <a
            href="#collection"
            className="mt-9 inline-block border border-white px-9 py-4 text-xs tracking-[.2em] transition hover:bg-white hover:text-black"
          >
            EXPLORE COLLECTION
          </a>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-6 py-20">
        <div className="mb-12 text-center">
          <p className="text-xs tracking-[.35em] text-[#b18b50]">
            CURATED FOR YOU
          </p>

          <h2 className="mt-4 font-serif text-4xl">
            Explore Our Collections
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Men */}
          <a
            href="#collection"
            onClick={() => setCategory("Men")}
            className="group relative h-[350px] overflow-hidden bg-[#e9e1d5]"
          >
            <div
              className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-105"
              style={{
                backgroundImage:
                  "url('https://images.unsplash.com/photo-1617137968427-85924c800a22?w=900')",
              }}
            />

            <div className="absolute inset-0 bg-black/25" />

            <div className="absolute bottom-10 left-10 text-white">
              <h3 className="font-serif text-4xl">Men</h3>
              <p className="mt-2 text-xs tracking-widest">
                DISCOVER MORE →
              </p>
            </div>
          </a>

          {/* Women */}
          <a
            href="#collection"
            onClick={() => setCategory("Women")}
            className="group relative h-[350px] overflow-hidden bg-[#e9e1d5]"
          >
            <div
              className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-105"
              style={{
                backgroundImage:
                  "url('https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900')",
              }}
            />

            <div className="absolute inset-0 bg-black/25" />

            <div className="absolute bottom-10 left-10 text-white">
              <h3 className="font-serif text-4xl">Women</h3>
              <p className="mt-2 text-xs tracking-widest">
                DISCOVER MORE →
              </p>
            </div>
          </a>
        </div>
      </section>

      {/* Products */}
      <section id="collection" className="bg-[#f2eee7] px-6 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-xs tracking-[.35em] text-[#b18b50]">
              HANDPICKED SELECTION
            </p>

            <h2 className="mt-4 font-serif text-4xl">
              Featured Products
            </h2>
          </div>

          {/* Product Search */}
          <div className="mx-auto mt-10 max-w-xl">
            <div className="flex items-center border border-[#d8cfc1] bg-white">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products, categories..."
                aria-label="Search products"
                className="w-full bg-transparent px-5 py-4 text-sm outline-none"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="px-5 text-xs tracking-widest text-gray-500 hover:text-[#b18b50]"
                >
                  CLEAR
                </button>
              )}
            </div>
          </div>

          {/* Category Filters */}
          <div className="my-10 flex justify-center gap-4">
            {["All", "Men", "Women"].map((item) => (
              <button
                key={item}
                onClick={() => setCategory(item)}
                className={`px-6 py-3 text-xs tracking-widest transition ${
                  category === item
                    ? "bg-[#252525] text-white"
                    : "border border-[#252525] hover:bg-[#252525] hover:text-white"
                }`}
              >
                {item.toUpperCase()}
              </button>
            ))}
          </div>

          {/* Result Count */}
          {!productsLoading && !productsError && (
            <p className="mb-6 text-center text-xs text-gray-500">
              {filteredProducts.length} product
              {filteredProducts.length !== 1 ? "s" : ""} found
            </p>
          )}

          {/* Product Grid */}
          {productsLoading ? (
            <div className="py-16 text-center text-sm text-gray-500">
              Loading products...
            </div>
          ) : productsError ? (
            <div className="py-16 text-center">
              <h3 className="font-serif text-2xl">Products could not load</h3>
              <p className="mt-3 text-sm text-gray-500">{productsError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-6 border border-[#252525] px-7 py-3 text-xs tracking-widest transition hover:bg-[#252525] hover:text-white"
              >
                TRY AGAIN
              </button>
            </div>
          ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {filteredProducts.map((product) => (
                <article key={product.id} className="group">
                  <Link
                    href={`/products/${product.id}`}
                    className="block"
                  >
                    <div
                      className="relative h-[340px] overflow-hidden bg-[#e5ded3] bg-cover bg-center"
                      style={{
                        backgroundImage: `url('${product.image}')`,
                      }}
                    >
                      <span className="absolute left-3 top-3 bg-white px-3 py-2 text-[9px] tracking-widest">
                        {product.label}
                      </span>
                    </div>

                    <div className="pt-5">
                      <p className="text-[10px] tracking-widest text-gray-500">
                        {product.category.toUpperCase()}
                      </p>

                      <h3 className="mt-2 font-serif text-lg">
                        {product.name}
                      </h3>

                      <p className="mt-2 text-sm">
                        ₹{product.price.toLocaleString("en-IN")}
                      </p>
                    </div>
                  </Link>

                  <Link
                    href={`/products/${product.id}`}
                    className="mt-5 block w-full border border-[#252525] py-3 text-center text-xs tracking-widest transition hover:bg-[#252525] hover:text-white"
                  >
                    VIEW DETAILS
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="py-16 text-center">
              <h3 className="font-serif text-2xl">
                No products found
              </h3>

              <p className="mt-3 text-sm text-gray-500">
                Try another search or select a different category.
              </p>

              <button
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
                className="mt-6 border border-[#252525] px-7 py-3 text-xs tracking-widest transition hover:bg-[#252525] hover:text-white"
              >
                RESET SEARCH
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Brand Story */}
      <section id="about" className="px-6 py-24 text-center">
        <p className="text-xs tracking-[.35em] text-[#b18b50]">
          OUR PHILOSOPHY
        </p>

        <h2 className="mt-5 font-serif text-4xl">
          Elegance Never Goes Out of Style.
        </h2>

        <p className="mx-auto mt-6 max-w-2xl text-sm leading-8 text-gray-600">
          At The Royal Wardrobe, we believe fashion is more than
          clothing. It is an expression of individuality, confidence
          and timeless sophistication.
        </p>
      </section>

      {/* Footer */}
      <footer
        id="contact"
        className="bg-[#252525] px-6 py-14 text-center text-white"
      >
        <h2 className="font-serif text-3xl tracking-wider">
          THE ROYAL WARDROBE
        </h2>

        <p className="mt-4 text-xs tracking-widest text-gray-400">
          WHERE FASHION MEETS ROYALTY
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-6 text-xs tracking-widest text-gray-400">
          <Link href="/" className="hover:text-[#c9a96e] transition">
            HOME
          </Link>

          <Link href="/profile" className="hover:text-[#c9a96e] transition">
            MY ACCOUNT
          </Link>

          <Link href="/orders" className="hover:text-[#c9a96e] transition">
            MY ORDERS
          </Link>
        </div>

        <div className="mt-10 border-t border-white/20 pt-7">
          <p className="text-xs text-gray-400">
            © 2026 The Royal Wardrobe. All rights reserved.
          </p>

          <Link
            href="/admin/login"
            className="mt-5 inline-block text-[10px] tracking-[0.25em] text-gray-500 transition hover:text-[#c9a96e]"
          >
            ADMIN LOGIN
          </Link>
        </div>
      </footer>
    </main>
  );
}
