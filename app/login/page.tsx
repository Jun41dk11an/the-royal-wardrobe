
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type GuestCartItem = {
  productId: string;
  size: string;
  quantity: number;
};

async function migrateGuestData(userId: string) {
  const supabase = createClient();

  const savedCart = localStorage.getItem("royal-wardrobe-cart");
  const savedWishlist = localStorage.getItem(
    "royal-wardrobe-wishlist"
  );

  const guestCart: GuestCartItem[] = savedCart
    ? JSON.parse(savedCart)
    : [];

  const guestWishlist: string[] = savedWishlist
    ? JSON.parse(savedWishlist)
    : [];

  if (!Array.isArray(guestCart) || !Array.isArray(guestWishlist)) {
    throw new Error("Invalid guest shopping data.");
  }

  // Merge guest cart with account cart
  if (guestCart.length > 0) {
    const { data: existingCart, error: fetchError } = await supabase
      .from("cart_items")
      .select("product_id, size, quantity")
      .eq("user_id", userId);

    if (fetchError) throw fetchError;

    const mergedCart = new Map<string, number>();

    (existingCart || []).forEach((item) => {
      const key = JSON.stringify([item.product_id, item.size]);
      mergedCart.set(key, item.quantity);
    });

    guestCart.forEach((item) => {
      if (
        typeof item.productId !== "string" ||
        typeof item.size !== "string" ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      ) {
        return;
      }

      const key = JSON.stringify([item.productId, item.size]);
      const currentQuantity = mergedCart.get(key) || 0;

      mergedCart.set(key, currentQuantity + item.quantity);
    });

    const rows = Array.from(mergedCart.entries()).map(
      ([key, quantity]) => {
        const [productId, size] = JSON.parse(key);

        return {
          user_id: userId,
          product_id: productId,
          size,
          quantity,
        };
      }
    );

    const { error } = await supabase
      .from("cart_items")
      .upsert(rows, {
        onConflict: "user_id,product_id,size",
      });

    if (error) throw error;
  }

  // Merge guest wishlist
  if (guestWishlist.length > 0) {
    const rows = [
      ...new Set(
        guestWishlist.filter(
          (id) => typeof id === "string" && id.length > 0
        )
      ),
    ].map((productId) => ({
      user_id: userId,
      product_id: productId,
    }));

    if (rows.length > 0) {
      const { error } = await supabase
        .from("wishlist_items")
        .upsert(rows, {
          onConflict: "user_id,product_id",
        });

      if (error) throw error;
    }
  }

  // Clear guest data only after successful migration
  localStorage.removeItem("royal-wardrobe-cart");
  localStorage.removeItem("royal-wardrobe-wishlist");
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (error && typeof error === "object") {
    const details = error as {
      message?: string;
      details?: string;
      hint?: string;
      code?: string;
    };

    return [
      details.message,
      details.details,
      details.hint,
      details.code ? `Code: ${details.code}` : "",
    ]
      .filter(Boolean)
      .join(" | ");
  }

  return String(error);
}

export default function LoginPage() {
  const supabase = createClient();
  const router = useRouter();

  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (isLogin) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        if (!data.user) {
          throw new Error("Could not retrieve your account.");
        }

        // Transfer guest shopping data to the account
        try {
          await migrateGuestData(data.user.id);
        } catch (migrationError: unknown) {
          const details = getErrorMessage(migrationError);

          console.error("Guest migration error details:", migrationError);

          setMessage(
            `Login successful, but guest data sync failed: ${details}`
          );

          return;
        }

        // Reload the app so CartProvider fetches account data
        window.location.assign("/");
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
          },
        });

        if (error) throw error;

        setMessage(
          "Account created! Please check your email to verify your account."
        );
      }
    } catch (error) {
      setMessage(getErrorMessage(error) || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f8f5ef] flex items-center justify-center px-5 py-12">
      <div className="w-full max-w-md bg-white p-8 md:p-10 shadow-sm">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-serif tracking-wide text-[#29251f]">
            THE ROYAL WARDROBE
          </h1>
          <p className="text-xs tracking-[0.25em] text-[#a58b5c] mt-3">
            WHERE FASHION MEETS ROYALTY
          </p>
        </div>

        <div className="flex border-b mb-8">
          <button
            type="button"
            onClick={() => {
              setIsLogin(true);
              setMessage("");
            }}
            className={`w-1/2 py-3 text-sm tracking-widest ${
              isLogin
                ? "border-b-2 border-[#a58b5c] text-black"
                : "text-gray-400"
            }`}
          >
            LOGIN
          </button>

          <button
            type="button"
            onClick={() => {
              setIsLogin(false);
              setMessage("");
            }}
            className={`w-1/2 py-3 text-sm tracking-widest ${
              !isLogin
                ? "border-b-2 border-[#a58b5c] text-black"
                : "text-gray-400"
            }`}
          >
            SIGN UP
          </button>
        </div>

        <h2 className="text-2xl font-serif text-center mb-2">
          {isLogin ? "Welcome Back" : "Create Your Account"}
        </h2>

        <p className="text-center text-sm text-gray-500 mb-8">
          {isLogin
            ? "Sign in to continue your royal experience."
            : "Join us and discover your style."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm mb-2">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full border border-gray-300 px-4 py-3 outline-none focus:border-[#a58b5c]"
            />
          </div>

          <div>
            <label className="block text-sm mb-2">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full border border-gray-300 px-4 py-3 outline-none focus:border-[#a58b5c]"
            />
          </div>

          {message && (
            <p className="text-sm text-center text-[#8a6d3b] break-words">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#29251f] text-white py-4 text-sm tracking-widest hover:bg-[#a58b5c] transition disabled:opacity-50"
          >
            {loading
              ? "PLEASE WAIT..."
              : isLogin
              ? "LOGIN"
              : "CREATE ACCOUNT"}
          </button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-8">
          By continuing, you agree to our Terms and Privacy Policy.
        </p>

        <div className="text-center mt-6">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="text-sm text-[#8a6d3b] hover:underline"
          >
            ← Back to Home
          </button>
        </div>
      </div>
    </main>
  );
}
