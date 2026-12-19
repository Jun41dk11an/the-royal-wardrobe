
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Product } from "@/lib/supabase/product";

const BUCKET = "product-images";

const emptyForm = {
  name: "",
  category: "Men",
  price: "",
  original_price: "",
  description: "",
  sizes: ["S", "M", "L", "XL"],
  label: "",
  active: true,
};

export default function AdminProductsPage() {
  const router = useRouter();
  const supabase = createClient();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [newImages, setNewImages] = useState<File[]>([]);
  const [mainImageIndex, setMainImageIndex] = useState(0);

  async function loadProducts() {
    setLoading(true);
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/admin/login");
      return;
    }

    const { data: isAdmin, error: adminError } =
      await supabase.rpc("is_admin");

    if (adminError || !isAdmin) {
      router.replace("/admin/login");
      return;
    }

    const { data, error: fetchError } = await supabase
      .from("products")
      .select("*")
      .order("created_at", { ascending: false });

    if (fetchError) {
      setError(fetchError.message);
    } else {
      setProducts((data || []) as Product[]);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadProducts();
  }, []);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
    setExistingImages([]);
    setNewImages([]);
    setMainImageIndex(0);
    setError("");
    setMessage("");
  }

  function startEdit(product: Product) {
    setEditingId(product.id);

    setForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      original_price: product.original_price
        ? String(product.original_price)
        : "",
      description: product.description,
      sizes: product.sizes || [],
      label: product.label || "",
      active: product.active,
    });

    const gallery = product.images?.length
      ? product.images
      : [product.image];

    setExistingImages(gallery);
    setNewImages([]);
    setMainImageIndex(0);
    setError("");
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateField(
    field: keyof typeof emptyForm,
    value: string | boolean | string[]
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function toggleSize(size: string) {
    setForm((current) => ({
      ...current,
      sizes: current.sizes.includes(size)
        ? current.sizes.filter((item) => item !== size)
        : [...current.sizes, size],
    }));
  }

  function addImages(files: FileList | null) {
    if (!files) return;

    const selected = Array.from(files);
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (
      selected.some(
        (file) =>
          !allowedTypes.includes(file.type) ||
          file.size > 5 * 1024 * 1024
      )
    ) {
      setError("Use JPG, PNG or WEBP images. Maximum 5 MB per image.");
      return;
    }

    if (existingImages.length + newImages.length + selected.length > 8) {
      setError("You can add a maximum of 8 images per product.");
      return;
    }

    setError("");
    setNewImages((current) => [...current, ...selected]);
  }

  function removeExistingImage(index: number) {
    setExistingImages((current) =>
      current.filter((_, i) => i !== index)
    );

    setMainImageIndex((current) => {
      if (index === current) return 0;
      if (index < current) return current - 1;
      return current;
    });
  }

  function removeNewImage(index: number) {
    const existingCount = existingImages.length;

    setNewImages((current) =>
      current.filter((_, i) => i !== index)
    );

    setMainImageIndex((current) => {
      if (current === existingCount + index) {
        return 0;
      }
      if (current > existingCount + index) {
        return current - 1;
      }
      return current;
    });
  }

  async function uploadImages(files: File[]) {
    const uploadedUrls: string[] = [];

    for (const file of files) {
      const extension =
        file.name.split(".").pop()?.toLowerCase() || "jpg";

      const filePath = `${crypto.randomUUID()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        throw new Error(uploadError.message);
      }

      const { data } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(filePath);

      uploadedUrls.push(data.publicUrl);
    }

    return uploadedUrls;
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!form.name.trim()) {
      setError("Product name is required.");
      return;
    }

    const price = Number(form.price);

    const originalPrice = form.original_price
      ? Number(form.original_price)
      : null;

    if (!Number.isFinite(price) || price <= 0) {
      setError("Enter a valid selling price.");
      return;
    }

    if (
      originalPrice !== null &&
      (!Number.isFinite(originalPrice) || originalPrice < 0)
    ) {
      setError("Enter a valid original price.");
      return;
    }

    if (form.sizes.length === 0) {
      setError("Select at least one available size.");
      return;
    }

    if (existingImages.length + newImages.length === 0) {
      setError("Upload at least one product image.");
      return;
    }

    setSaving(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        throw new Error("Please log in again.");
      }

      const { data: isAdmin, error: adminError } =
        await supabase.rpc("is_admin");

      if (adminError || !isAdmin) {
        throw new Error("Administrator access required.");
      }

      const uploadedUrls = await uploadImages(newImages);
      const allImages = [...existingImages, ...uploadedUrls];

      const selectedMainImage = allImages[mainImageIndex];

      if (!selectedMainImage) {
        throw new Error("Please select a main product image.");
      }

      const productData = {
        name: form.name.trim(),
        category: form.category,
        price,
        original_price: originalPrice,
        image: selectedMainImage,
        images: allImages,
        description: form.description.trim(),
        sizes: form.sizes,
        label: form.label.trim(),
        active: form.active,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId);

        if (updateError) {
          throw new Error(updateError.message);
        }
      } else {
        const { error: insertError } = await supabase
          .from("products")
          .insert({
            id: crypto.randomUUID(),
            ...productData,
          });

        if (insertError) {
          throw new Error(insertError.message);
        }
      }

      const wasEditing = Boolean(editingId);

      resetForm();
      await loadProducts();

      setMessage(
        wasEditing
          ? "Product updated successfully."
          : "Product added successfully."
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(product: Product) {
    setError("");
    setMessage("");

    const { error: updateError } = await supabase
      .from("products")
      .update({ active: !product.active })
      .eq("id", product.id);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setMessage("Product status updated.");
    await loadProducts();
  }

  async function deleteProduct(product: Product) {
    setError("");
    setMessage("");

    const { count, error: checkError } = await supabase
      .from("order_items")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("product_id", product.id);

    if (checkError) {
      setError(
        "Unable to check previous orders. Product was not deleted. " +
          checkError.message
      );
      return;
    }

    if (count !== null && count > 0) {
      setError(
        `"${product.name}" cannot be deleted because it is linked to ${count} previous order item(s). Please deactivate it instead.`
      );
      return;
    }

    const confirmed = window.confirm(
      `Permanently delete "${product.name}"? This cannot be undone.`
    );

    if (!confirmed) return;

    const { error: deleteError } = await supabase
      .from("products")
      .delete()
      .eq("id", product.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setMessage("Product deleted successfully.");
    await loadProducts();
  }

  const gallery = [
    ...existingImages.map((url) => ({
      url,
      isNew: false,
    })),
    ...newImages.map((file) => ({
      url: URL.createObjectURL(file),
      isNew: true,
    })),
  ];

  return (
    <main className="min-h-screen bg-[#f8f5ef] text-[#25221d]">
      <header className="bg-[#25221d] px-6 py-6 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div>
            <p className="text-xs tracking-[0.3em] text-[#c9a96e]">
              THE ROYAL WARDROBE
            </p>

            <h1 className="mt-2 font-serif text-2xl">
              Product Management
            </h1>
          </div>

          <button
            onClick={() => router.push("/admin")}
            className="border border-white/40 px-5 py-2 text-sm transition hover:bg-white hover:text-black"
          >
            BACK TO DASHBOARD
          </button>
        </div>
      </header>

      <section className="mx-auto max-w-7xl space-y-10 px-5 py-10">
        {message && (
          <p className="bg-green-50 p-4 text-sm text-green-700">
            {message}
          </p>
        )}

        {error && (
          <p className="bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="border border-[#e8dfd0] bg-white p-6 md:p-8">
          <h2 className="mb-2 font-serif text-2xl">
            {editingId ? "Edit Product" : "Add New Product"}
          </h2>

          <p className="mb-8 text-sm text-gray-500">
            Manage your Royal Wardrobe catalogue.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm">
                  Product Name *
                </label>

                <input
                  required
                  value={form.name}
                  onChange={(e) =>
                    updateField("name", e.target.value)
                  }
                  className="w-full border border-gray-300 p-3 text-sm"
                  placeholder="Midnight Velvet Blazer"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">
                  Category *
                </label>

                <select
                  value={form.category}
                  onChange={(e) =>
                    updateField("category", e.target.value)
                  }
                  className="w-full border border-gray-300 p-3 text-sm"
                >
                  <option value="Men">Men</option>
                  <option value="Women">Women</option>
                  <option value="Unisex">Unisex</option>
                  <option value="Accessories">Accessories</option>
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm">
                  Selling Price (₹) *
                </label>

                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={(e) =>
                    updateField("price", e.target.value)
                  }
                  className="w-full border border-gray-300 p-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">
                  Original Price (₹)
                </label>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.original_price}
                  onChange={(e) =>
                    updateField("original_price", e.target.value)
                  }
                  className="w-full border border-gray-300 p-3 text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">
                  Product Label
                </label>

                <input
                  value={form.label}
                  onChange={(e) =>
                    updateField("label", e.target.value)
                  }
                  className="w-full border border-gray-300 p-3 text-sm"
                  placeholder="BESTSELLER / NEW ARRIVAL"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm">
                  Availability
                </label>

                <select
                  value={String(form.active)}
                  onChange={(e) =>
                    updateField("active", e.target.value === "true")
                  }
                  className="w-full border border-gray-300 p-3 text-sm"
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm">
                Description *
              </label>

              <textarea
                value={form.description}
                onChange={(e) =>
                  updateField("description", e.target.value)
                }
                rows={4}
                className="w-full border border-gray-300 p-3 text-sm"
                placeholder="Describe the product..."
              />
            </div>

            <div>
              <label className="mb-3 block text-sm">
                Available Sizes *
              </label>

              <div className="flex flex-wrap gap-3">
                {["XS", "S", "M", "L", "XL", "XXL"].map((size) => (
                  <label
                    key={size}
                    className={`cursor-pointer border px-5 py-3 text-sm ${
                      form.sizes.includes(size)
                        ? "border-[#25221d] bg-[#25221d] text-white"
                        : "border-gray-300"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={form.sizes.includes(size)}
                      onChange={() => toggleSize(size)}
                      className="sr-only"
                    />

                    {size}
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-3 block text-sm">
                Product Images * (Maximum 8 images, 5 MB each)
              </label>

              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={(e) => addImages(e.target.files)}
                className="w-full border border-gray-300 bg-white p-3 text-sm"
              />

              {gallery.length > 0 && (
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {gallery.map((item, index) => (
                    <div
                      key={`${item.url}-${index}`}
                      className={`relative border-2 p-2 ${
                        mainImageIndex === index
                          ? "border-[#a88750]"
                          : "border-gray-200"
                      }`}
                    >
                      <img
                        src={item.url}
                        alt={`Product image ${index + 1}`}
                        className="h-36 w-full object-cover"
                      />

                      <button
                        type="button"
                        onClick={() => setMainImageIndex(index)}
                        className="mt-2 w-full bg-[#25221d] px-2 py-2 text-[10px] tracking-wider text-white"
                      >
                        {mainImageIndex === index
                          ? "MAIN IMAGE"
                          : "SET AS MAIN"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          item.isNew
                            ? removeNewImage(
                                index - existingImages.length
                              )
                            : removeExistingImage(index)
                        }
                        className="mt-2 w-full border border-red-300 px-2 py-2 text-[10px] text-red-600"
                      >
                        REMOVE
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-4">
              <button
                type="submit"
                disabled={saving}
                className="bg-[#25221d] px-8 py-4 text-xs tracking-widest text-white transition hover:bg-[#a88750] disabled:opacity-50"
              >
                {saving
                  ? "SAVING..."
                  : editingId
                    ? "UPDATE PRODUCT"
                    : "ADD PRODUCT"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="border border-gray-400 px-8 py-4 text-xs tracking-widest"
                >
                  CANCEL EDIT
                </button>
              )}
            </div>
          </form>
        </div>

        <div>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-2xl">
                Existing Products
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                {products.length} products in your catalogue.
              </p>
            </div>

            <button
              onClick={loadProducts}
              className="border border-[#a88750] px-5 py-2 text-sm text-[#806438]"
            >
              REFRESH
            </button>
          </div>

          {loading ? (
            <div className="bg-white p-10 text-center text-gray-500">
              Loading products...
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white p-10 text-center">
              No products found.
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="overflow-hidden border border-[#e8dfd0] bg-white"
                >
                  <img
                    src={product.image}
                    alt={product.name}
                    className="h-64 w-full object-cover"
                  />

                  <div className="space-y-3 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-serif text-lg">
                        {product.name}
                      </h3>

                      <span
                        className={`shrink-0 px-2 py-1 text-[10px] ${
                          product.active
                            ? "bg-green-50 text-green-700"
                            : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {product.active ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </div>

                    <p className="text-xs text-gray-500">
                      {product.category} · ID: {product.id}
                    </p>

                    <p className="font-medium">
                      ₹{Number(product.price).toLocaleString("en-IN")}
                    </p>

                    <p className="text-xs text-gray-500">
                      {product.images?.length || 1} image(s)
                    </p>

                    <div className="grid grid-cols-2 gap-2 pt-3">
                      <button
                        onClick={() => startEdit(product)}
                        className="bg-[#25221d] px-3 py-3 text-xs text-white transition hover:bg-[#a88750]"
                      >
                        EDIT
                      </button>

                      <button
                        onClick={() => toggleActive(product)}
                        className="border border-[#25221d] px-3 py-3 text-xs"
                      >
                        {product.active ? "DEACTIVATE" : "ACTIVATE"}
                      </button>

                      <button
                        onClick={() => deleteProduct(product)}
                        className="col-span-2 border border-red-300 px-3 py-3 text-xs text-red-600"
                      >
                        DELETE PRODUCT
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
