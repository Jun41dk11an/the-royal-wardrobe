
"use client";

import { Suspense, useEffect, useState } from "react";
import { useCart } from "@/lib/cart-context";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { getProductById, type Product } from "@/lib/supabase/product";

function ProductDetailsContent() {
  const {
    addToCart,
    addToWishlist,
    removeFromWishlist,
    isWishlisted,
  } = useCart();

  const params = useParams<{ id: string }>();
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadProduct() {
      try {
        setLoading(true);
        setError("");

        const result = await getProductById(params.id);

        if (isMounted) {
          setProduct(result);
        }
      } catch {
        if (isMounted) {
          setError("Unable to load this product. Please try again.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadProduct();

    return () => {
      isMounted = false;
    };
  }, [params.id]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#faf8f4] p-12 text-center">
        Loading product...
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#faf8f4] p-12 text-center">
        <h1 className="font-serif text-3xl">Something went wrong</h1>
        <p className="mt-4 text-gray-600">{error}</p>
        <Link href="/" className="mt-6 inline-block underline">
          Return Home
        </Link>
      </main>
    );
  }

  if (!product) {
    return (
      <main className="min-h-screen bg-[#faf8f4] p-12 text-center">
        <h1 className="font-serif text-4xl">Product Not Found</h1>
        <Link href="/" className="mt-6 inline-block underline">
          Return Home
        </Link>
      </main>
    );
  }

  const wishlisted = isWishlisted(product.id);

  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#252525]">
      <header className="flex items-center justify-between border-b border-[#e9e1d5] px-6 py-6">
        <Link href="/" className="font-serif text-xl font-bold tracking-wider">
          THE ROYAL WARDROBE
        </Link>

        <div className="flex items-center gap-6">
          <Link href="/cart" className="text-xs tracking-widest">
            BAG
          </Link>
          <Link href="/wishlist" className="text-xs tracking-widest">
            WISHLIST
          </Link>
          <button
            onClick={() => router.push("/")}
            className="text-xs tracking-widest"
          >
            BACK TO STORE
          </button>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-12 px-6 py-16 md:grid-cols-2">
        <div>
          <img
            src={product.image}
            alt={product.name}
            className="h-[550px] w-full object-cover"
          />

          <div className="mt-4 grid grid-cols-2 gap-4">
            {product.images.map((image, index) => (
              <img
                key={index}
                src={image}
                alt={`${product.name} view ${index + 1}`}
                className="h-64 w-full object-cover"
              />
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-center">
          <p className="text-xs tracking-[.3em] text-[#b18b50]">
            {product.label}
          </p>

          <h1 className="mt-5 font-serif text-4xl md:text-5xl">
            {product.name}
          </h1>

          <p className="mt-5 text-xl font-medium">
            ₹{Number(product.price).toLocaleString("en-IN")}
          </p>

          {product.original_price !== null && (
            <p className="mt-1 text-sm text-gray-500 line-through">
              ₹{Number(product.original_price).toLocaleString("en-IN")}
            </p>
          )}

          <div className="my-8 border-t border-[#e9e1d5]" />

          <p className="text-sm leading-8 text-gray-600">
            {product.description}
          </p>

          <h3 className="mb-4 mt-10 text-xs tracking-widest">
            SELECT YOUR SIZE
          </h3>

          <div className="flex flex-wrap gap-3">
            {product.sizes.map((size) => (
              <button
                key={size}
                onClick={() => {
                  setSelectedSize(size);
                  setAdded(false);
                }}
                className={`h-12 w-12 border text-sm transition ${
                  selectedSize === size
                    ? "border-black bg-black text-white"
                    : "border-gray-300 hover:border-black"
                }`}
              >
                {size}
              </button>
            ))}
          </div>

          <button
            onClick={() => {
              addToCart(product.id, selectedSize);
              setAdded(true);
            }}
            disabled={!selectedSize}
            className="mt-10 w-full bg-[#252525] py-5 text-xs tracking-[.2em] text-white transition hover:bg-[#b18b50] disabled:cursor-not-allowed disabled:opacity-40"
          >
            ADD TO BAG
          </button>

          {added && (
            <p className="mt-4 text-center text-sm text-green-700">
              Product successfully added to your bag!
            </p>
          )}

          <button
            onClick={() => {
              if (wishlisted) {
                removeFromWishlist(product.id);
              } else {
                addToWishlist(product.id);
              }
            }}
            className="mt-4 w-full border border-[#252525] py-5 text-xs tracking-[.2em] transition hover:bg-[#b18b50] hover:text-white"
          >
            {wishlisted ? "♥ REMOVE FROM WISHLIST" : "♡ ADD TO WISHLIST"}
          </button>

          <div className="mt-8 border-t border-[#e9e1d5] pt-6 text-xs leading-7 text-gray-500">
            Premium fashion collection
            <br />
            Designed for timeless style
            <br />
            Customer support available
          </div>
        </div>
      </section>
    </main>
  );
}

export default function ProductPage() {
  return (
    <Suspense fallback={<div>Loading product...</div>}>
      <ProductDetailsContent />
    </Suspense>
  );
}
