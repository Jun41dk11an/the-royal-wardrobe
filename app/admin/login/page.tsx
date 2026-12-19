"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { error: loginError } =
      await supabase.auth.signInWithPassword({
        email,
        password,
      });

    if (loginError) {
      setError("Invalid admin email or password.");
      setLoading(false);
      return;
    }

    const { data: isAdmin, error: adminError } =
      await supabase.rpc("is_admin");

    if (adminError || !isAdmin) {
      await supabase.auth.signOut();
      setError("Access denied. This account is not an administrator.");
      setLoading(false);
      return;
    }

    router.replace("/admin");
    router.refresh();
  }

  return (
    <main className="min-h-screen bg-[#f8f5ef] flex items-center justify-center px-5">
      <div className="w-full max-w-md bg-white p-8 md:p-10 shadow-xl border border-[#e8dfd0]">
        <div className="text-center mb-9">
          <p className="text-xs tracking-[0.35em] text-[#a88750] mb-3">
            THE ROYAL WARDROBE
          </p>

          <h1 className="text-3xl font-serif text-[#25221d]">
            Admin Login
          </h1>

          <p className="text-sm text-gray-500 mt-3">
            Sign in to manage store orders.
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm mb-2 text-gray-700">
              Admin Email
            </label>

            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 px-4 py-3 outline-none focus:border-[#a88750]"
              placeholder="Enter admin email"
            />
          </div>

          <div>
            <label className="block text-sm mb-2 text-gray-700">
              Password
            </label>

            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-gray-300 px-4 py-3 outline-none focus:border-[#a88750]"
              placeholder="Enter admin password"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 p-3">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#25221d] text-white py-3 tracking-widest text-sm hover:bg-[#a88750] transition disabled:opacity-50"
          >
            {loading ? "SIGNING IN..." : "SIGN IN"}
          </button>
        </form>

        <div className="text-center mt-7">
          <Link
            href="/"
            className="text-sm text-gray-500 hover:text-[#a88750]"
          >
            ← Back to Store
          </Link>
        </div>
      </div>
    </main>
  );
}