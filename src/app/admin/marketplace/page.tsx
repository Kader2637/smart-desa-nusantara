"use client";

import React, { useEffect, useState } from "react";
import { DataTable, type ColumnDef } from "@/components/DataTable";
import { Plus, Trash2, X, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah, formatDateTime } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";

export default function AdminMarketplacePage() {
  const showToast = useUIStore((s) => s.showToast);
  const [tab, setTab] = useState<"products" | "orders" | "categories">("products");
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [stores, setStores] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [prodModal, setProdModal] = useState(false);
  const [catName, setCatName] = useState("");
  const [prodForm, setProdForm] = useState({
    name: "",
    store_id: "",
    category_id: "",
    price: "",
    stock: "10",
    unit: "pcs",
    description: "",
  });
  const [imageFile, setImageFile] = useState<File | null>(null);

  const loadAll = async () => {
    setLoading(true);
    const supabase = createClient();
    const [prodRes, ordRes, catRes, storeRes] = await Promise.all([
      supabase
        .from("products")
        .select("*, seller_stores(name), product_categories(name), product_images(image_url)")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
      supabase
        .from("orders")
        .select("*, profiles(full_name), seller_stores(name)")
        .order("created_at", { ascending: false }),
      supabase.from("product_categories").select("*").order("name"),
      supabase.from("seller_stores").select("id, name"),
    ]);
    if (prodRes.data) setProducts(prodRes.data);
    if (ordRes.data) setOrders(ordRes.data);
    if (catRes.data) {
      setCategories(catRes.data);
      if (catRes.data[0] && !prodForm.category_id) {
        setProdForm((f) => ({ ...f, category_id: catRes.data[0].id }));
      }
    }
    if (storeRes.data) {
      setStores(storeRes.data);
      if (storeRes.data[0] && !prodForm.store_id) {
        setProdForm((f) => ({ ...f, store_id: storeRes.data[0].id }));
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const slug = `${prodForm.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;

    const { data: prod, error } = await supabase
      .from("products")
      .insert({
        name: prodForm.name,
        slug,
        store_id: prodForm.store_id,
        category_id: prodForm.category_id || null,
        price: Number(prodForm.price),
        stock: Number(prodForm.stock),
        unit: prodForm.unit,
        description: prodForm.description,
        status: "active",
      })
      .select("id")
      .single();

    if (error || !prod) {
      showToast(error?.message || "Gagal menambah produk", "error");
      return;
    }

    if (imageFile) {
      const ext = imageFile.name.split(".").pop() || "jpg";
      const path = `${prod.id}/main.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("products")
        .upload(path, imageFile, { upsert: true });
      if (!upErr) {
        const { data: urlData } = supabase.storage.from("products").getPublicUrl(path);
        await supabase.from("product_images").insert({
          product_id: prod.id,
          image_url: urlData.publicUrl,
          is_primary: true,
        });
      }
    }

    showToast("Produk berhasil ditambahkan ke Pasar Desa!", "success");
    setProdModal(false);
    setImageFile(null);
    loadAll();
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm("Hapus produk ini?")) return;
    const supabase = createClient();
    await supabase
      .from("products")
      .update({ deleted_at: new Date().toISOString(), status: "inactive" })
      .eq("id", id);
    showToast("Produk dihapus", "success");
    loadAll();
  };

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("orders")
      .update({ order_status: status })
      .eq("id", orderId);
    if (!error) {
      showToast(`Status pesanan diubah ke ${status}`, "success");
      loadAll();
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    const supabase = createClient();
    const slug = catName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const { error } = await supabase
      .from("product_categories")
      .insert({ name: catName.trim(), slug });
    if (error) {
      showToast(error.message, "error");
      return;
    }
    setCatName("");
    showToast("Kategori ditambahkan", "success");
    loadAll();
  };

  const productCols: ColumnDef<any>[] = [
    {
      accessorKey: "name",
      header: "Produk",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <img
            src={
              row.original.product_images?.[0]?.image_url ||
              "https://images.unsplash.com/photo-1586201375761-83865001e31c?w=200&q=80"
            }
            alt={row.original.name}
            className="w-10 h-10 rounded-lg object-cover bg-slate-100"
          />
          <div>
            <p className="font-semibold text-[#111827]">{row.original.name}</p>
            <p className="text-xs text-[#64748B]">
              {row.original.seller_stores?.name}
            </p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "product_categories.name",
      header: "Kategori",
      cell: ({ row }) => row.original.product_categories?.name || "-",
    },
    {
      accessorKey: "price",
      header: "Harga",
      cell: ({ row }) => formatRupiah(Number(row.original.price)),
    },
    { accessorKey: "stock", header: "Stok" },
    {
      id: "actions",
      header: "Aksi",
      cell: ({ row }) => (
        <button
          onClick={() => handleDeleteProduct(row.original.id)}
          className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-red-50 text-[#DC2626]"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  const orderCols: ColumnDef<any>[] = [
    {
      accessorKey: "order_number",
      header: "No. Pesanan",
      cell: ({ row }) => (
        <div>
          <p className="font-bold text-[#122E53]">{row.original.order_number}</p>
          <p className="text-xs text-[#64748B]">
            {formatDateTime(row.original.created_at)}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "profiles.full_name",
      header: "Pembeli",
      cell: ({ row }) => row.original.profiles?.full_name || "Warga",
    },
    {
      accessorKey: "total_amount",
      header: "Total",
      cell: ({ row }) => formatRupiah(Number(row.original.total_amount)),
    },
    {
      accessorKey: "payment_method",
      header: "Pembayaran",
      cell: ({ row }) => (
        <span className="uppercase text-xs font-semibold">
          {row.original.payment_method}
        </span>
      ),
    },
    {
      accessorKey: "order_status",
      header: "Status Pesanan",
      cell: ({ row }) => (
        <select
          value={row.original.order_status}
          onChange={(e) =>
            handleUpdateOrderStatus(row.original.id, e.target.value)
          }
          className="px-2.5 py-1 text-xs font-semibold border border-[#E5E7EB] rounded-lg bg-white"
        >
          <option value="pending">Pending</option>
          <option value="confirmed">Dikonfirmasi</option>
          <option value="processing">Diproses</option>
          <option value="shipped">Dikirim</option>
          <option value="completed">Selesai</option>
          <option value="cancelled">Dibatalkan</option>
        </select>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">
            Manajemen Pasar Desa
          </h1>
          <p className="text-sm text-[#64748B]">
            Kelola produk UMKM, kategori, dan pesanan warga.
          </p>
        </div>
        <button
          onClick={() => setProdModal(true)}
          className="px-4 py-2.5 bg-[#122E53] hover:bg-[#1B3D68] text-white text-sm font-semibold rounded-xl flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[#E5E7EB]">
        {[
          { id: "products", label: `Produk (${products.length})` },
          { id: "orders", label: `Pesanan (${orders.length})` },
          { id: "categories", label: `Kategori (${categories.length})` },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors ${
              tab === t.id
                ? "border-[#122E53] text-[#122E53]"
                : "border-transparent text-[#64748B]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "products" && (
        <DataTable
          data={products}
          columns={productCols}
          loading={loading}
          searchPlaceholder="Cari produk..."
        />
      )}

      {tab === "orders" && (
        <DataTable
          data={orders}
          columns={orderCols}
          loading={loading}
          searchPlaceholder="Cari nomor pesanan atau pembeli..."
        />
      )}

      {tab === "categories" && (
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 space-y-4 w-full">
          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Nama kategori baru..."
              className="flex-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#122E53] text-white text-xs font-semibold rounded-xl"
            >
              Tambah
            </button>
          </form>
          <div className="divide-y divide-[#E5E7EB]">
            {categories.map((c) => (
              <div key={c.id} className="py-2.5 flex justify-between text-sm">
                <span className="font-medium">{c.name}</span>
                <span className="text-xs text-[#64748B]">{c.slug}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {prodModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-lg p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#111827]">
                Tambah Produk Pasar Desa
              </h2>
              <button onClick={() => setProdModal(false)}>
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleCreateProduct} className="space-y-3">
              <div>
                <label className="text-xs font-semibold">Nama Produk</label>
                <input
                  required
                  value={prodForm.name}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, name: e.target.value })
                  }
                  className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold">Toko</label>
                  <select
                    value={prodForm.store_id}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, store_id: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                  >
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold">Kategori</label>
                  <select
                    value={prodForm.category_id}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, category_id: e.target.value })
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
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-xs font-semibold">Harga (Rp)</label>
                  <input
                    type="number"
                    required
                    value={prodForm.price}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, price: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Stok</label>
                  <input
                    type="number"
                    required
                    value={prodForm.stock}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, stock: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold">Satuan</label>
                  <input
                    value={prodForm.unit}
                    onChange={(e) =>
                      setProdForm({ ...prodForm, unit: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold">Foto Produk</label>
                <label className="mt-1 border border-dashed border-[#E5E7EB] rounded-xl p-3 flex items-center gap-2 text-xs text-[#64748B] cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{imageFile ? imageFile.name : "Pilih foto produk"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
              <div>
                <label className="text-xs font-semibold">Deskripsi</label>
                <textarea
                  rows={2}
                  value={prodForm.description}
                  onChange={(e) =>
                    setProdForm({ ...prodForm, description: e.target.value })
                  }
                  className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProdModal(false)}
                  className="px-4 py-2 text-xs font-semibold border border-[#E5E7EB] rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold bg-[#122E53] text-white rounded-xl"
                >
                  Simpan Produk
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
