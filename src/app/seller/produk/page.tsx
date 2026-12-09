"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DataTable, type ColumnDef } from "@/components/DataTable";
import { Plus, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";

export default function SellerProdukPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadProducts = async () => {
    setLoading(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    const { data: seller } = await supabase
      .from("sellers")
      .select("seller_stores(id)")
      .eq("user_id", user.id)
      .single();

    const storeId = Array.isArray(seller?.seller_stores)
      ? seller.seller_stores[0]?.id
      : (seller?.seller_stores as any)?.id;

    if (storeId) {
      const { data } = await supabase
        .from("products")
        .select("*, product_categories(name), product_images(image_url)")
        .eq("store_id", storeId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
      if (data) setProducts(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleUpdateStock = async (id: string, stock: number) => {
    const supabase = createClient();
    await supabase.from("products").update({ stock }).eq("id", id);
    showToast("Stok diperbarui", "success");
    loadProducts();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus produk ini?")) return;
    const supabase = createClient();
    await supabase
      .from("products")
      .update({ deleted_at: new Date().toISOString(), status: "inactive" })
      .eq("id", id);
    showToast("Produk dihapus", "success");
    loadProducts();
  };

  const columns: ColumnDef<any>[] = [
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
              {row.original.product_categories?.name || "-"}
            </p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "price",
      header: "Harga",
      cell: ({ row }) => formatRupiah(Number(row.original.price)),
    },
    {
      accessorKey: "stock",
      header: "Stok",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <input
            type="number"
            defaultValue={row.original.stock}
            onBlur={(e) =>
              handleUpdateStock(row.original.id, Number(e.target.value))
            }
            className="w-16 px-2 py-1 text-xs border border-[#E5E7EB] rounded-lg"
          />
          <span className="text-xs text-[#64748B]">{row.original.unit}</span>
        </div>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      cell: ({ row }) => (
        <button
          onClick={() => handleDelete(row.original.id)}
          className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#DC2626] hover:bg-red-50"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">Produk Saya</h1>
          <p className="text-sm text-[#64748B]">
            Kelola katalog dan stok produk toko Anda.
          </p>
        </div>
        <Link
          href="/seller/produk/tambah"
          className="px-4 py-2.5 bg-[#122E53] hover:bg-[#1B3D68] text-white text-sm font-semibold rounded-xl flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Tambah Produk
        </Link>
      </div>

      <DataTable
        data={products}
        columns={columns}
        loading={loading}
        searchPlaceholder="Cari produk saya..."
      />
    </div>
  );
}
