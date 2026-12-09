"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Save, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUIStore } from "@/store/ui-store";

export default function TambahProdukSellerPage() {
  const router = useRouter();
  const showToast = useUIStore((s) => s.showToast);

  const [categories, setCategories] = useState<any[]>([]);
  const [storeId, setStoreId] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "",
    category_id: "",
    price: "",
    stock: "10",
    unit: "pcs",
    description: "",
  });

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const [catRes, userRes] = await Promise.all([
        supabase.from("product_categories").select("*").eq("is_active", true),
        supabase.auth.getUser(),
      ]);
      if (catRes.data) {
        setCategories(catRes.data);
        if (catRes.data[0]) {
          setForm((f) => ({ ...f, category_id: catRes.data[0].id }));
        }
      }
      if (userRes.data.user) {
        const { data: seller } = await supabase
          .from("sellers")
          .select("seller_stores(id)")
          .eq("user_id", userRes.data.user.id)
          .single();
        const sId = Array.isArray(seller?.seller_stores)
          ? seller.seller_stores[0]?.id
          : (seller?.seller_stores as any)?.id;
        if (sId) setStoreId(sId);
      }
    };
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId) {
      showToast("Toko belum terdaftar", "error");
      return;
    }
    setSaving(true);
    const supabase = createClient();
    const slug = `${form.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;

    const { data: prod, error } = await supabase
      .from("products")
      .insert({
        store_id: storeId,
        category_id: form.category_id || null,
        name: form.name,
        slug,
        price: Number(form.price),
        stock: Number(form.stock),
        unit: form.unit,
        description: form.description,
        status: "active",
      })
      .select("id")
      .single();

    if (error || !prod) {
      showToast(error?.message || "Gagal menambah produk", "error");
      setSaving(false);
      return;
    }

    if (file) {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${prod.id}/main.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("products")
        .upload(path, file, { upsert: true });
      if (!upErr) {
        const { data: urlData } = supabase.storage
          .from("products")
          .getPublicUrl(path);
        await supabase.from("product_images").insert({
          product_id: prod.id,
          image_url: urlData.publicUrl,
          is_primary: true,
        });
      }
    }

    showToast("Produk berhasil ditambahkan!", "success");
    router.push("/seller/produk");
  };

  return (
    <div className="space-y-5 w-full">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">Tambah Produk Baru</h1>
        <p className="text-sm text-[#64748B]">
          Produk yang ditambahkan akan langsung tampil di Pasar Desa Warga.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4 shadow-2xs"
      >
        <div>
          <label className="text-xs font-semibold">Nama Produk</label>
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Contoh: Beras Organik 5kg"
            className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold">Kategori</label>
            <select
              value={form.category_id}
              onChange={(e) =>
                setForm({ ...form, category_id: e.target.value })
              }
              className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold">Harga (Rp)</label>
            <input
              type="number"
              required
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              placeholder="65000"
              className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold">Stok Awal</label>
            <input
              type="number"
              required
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Satuan</label>
            <input
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              placeholder="pcs / kg / bungkus"
              className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold">Foto Produk</label>
          <label className="mt-1 border border-dashed border-[#E5E7EB] rounded-xl p-4 flex items-center gap-2 text-xs text-[#64748B] cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>{file ? file.name : "Pilih foto produk (JPG/PNG)"}</span>
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <div>
          <label className="text-xs font-semibold">Deskripsi Produk</label>
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Jelaskan kualitas dan detail produk..."
            className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#122E53] hover:bg-[#1B3D68] text-white text-sm font-semibold rounded-xl flex items-center gap-2"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Simpan Produk
        </button>
      </form>
    </div>
  );
}
