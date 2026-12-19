
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import LogoutButton from "./logout-button";

export default async function ProfilePage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-[#f8f5ef] px-5 py-16">
      <div className="max-w-2xl mx-auto bg-white p-8 md:p-12 shadow-sm">
        <p className="text-xs tracking-[0.25em] text-[#a58b5c] mb-3">
          THE ROYAL WARDROBE
        </p>

        <h1 className="text-3xl font-serif text-[#29251f] mb-3">
          My Account
        </h1>

        <p className="text-gray-500 mb-10">
          Welcome to your personal account.
        </p>

        <div className="border-y border-gray-200 py-6 mb-8">
          <p className="text-xs tracking-widest text-gray-400 mb-2">
            EMAIL ADDRESS
          </p>
          <p className="text-lg text-[#29251f] break-all">
            {user.email}
          </p>
        </div>

        <LogoutButton />

        <a
          href="/"
          className="block text-center text-sm text-[#8a6d3b] mt-6 hover:underline"
        >
          ← Back to Home
        </a>
      </div>
    </main>
  );
}
