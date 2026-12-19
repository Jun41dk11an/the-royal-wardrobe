
import { createClient } from "@/lib/supabase/client";

export type Product = {
  id: string;
  name: string;
  category: string;
  price: number;
  original_price: number | null;
  image: string;
  images: string[];
  description: string;
  sizes: string[];
  label: string;
  active: boolean;
};

export async function getProducts(): Promise<Product[]> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("active", true)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Error fetching products:", error.message);
    throw new Error("Unable to load products.");
  }

  return (data ?? []) as Product[];
}

export async function getProductById(
  id: string
): Promise<Product | null> {
  const supabase = createClient();

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .eq("id", id)
    .eq("active", true)
    .maybeSingle();

  if (error) {
    console.error("Error fetching product:", error.message);
    throw new Error("Unable to load product.");
  }

  return data as Product | null;
}
