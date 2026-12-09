"use client";

import React, { useEffect, useState } from "react";
import { DataTable, type ColumnDef } from "@/components/DataTable";
import { CheckCircle2, XCircle, Store, Eye, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUIStore } from "@/store/ui-store";

export default function ManajemenPenjualPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [sellers, setSellers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);

  const loadSellers = async () => {
    setLoading(true);
    const supabase = createClient();
    const { data, error } = await supabase
      .from("sellers")
      .select(
        "*, profiles:profiles!sellers_user_id_fkey(full_name, phone, email, address), seller_stores(*)"
      )
      .order("created_at", { ascending: false });

    if (error) {
      showToast(`Gagal memuat data penjual: ${error.message}`, "error");
    } else if (data) {
      setSellers(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadSellers();
  }, []);

  const updateStatus = async (id: string, status: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("sellers")
      .update({
        status,
        verified_at: status === "active" ? new Date().toISOString() : null,
      })
      .eq("id", id);

    if (error) {
      showToast("Gagal memperbarui status penjual", "error");
      return;
    }
    showToast(`Status penjual diubah menjadi ${status}`, "success");
    loadSellers();
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "profiles.full_name",
      header: "Pemilik / UMKM",
      cell: ({ row }) => (
        <div>
          <p className="font-semibold text-[#111827]">
            {row.original.profiles?.full_name || "-"}
          </p>
          <p className="text-xs text-[#64748B]">
            {row.original.profiles?.phone || row.original.profiles?.email}
          </p>
        </div>
      ),
    },
    {
      id: "store",
      header: "Nama Toko",
      cell: ({ row }) => {
        const store = Array.isArray(row.original.seller_stores)
          ? row.original.seller_stores[0]
          : row.original.seller_stores;
        return (
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#122E53] flex items-center justify-center shrink-0">
              <Store className="w-3.5 h-3.5" />
            </span>
            <span className="font-medium text-sm">
              {store?.name || "Belum ada toko"}
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "ktp_number",
      header: "No. KTP",
      cell: ({ row }) => row.original.ktp_number || "-",
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
            row.original.status === "active"
              ? "bg-emerald-50 text-[#16A34A]"
              : row.original.status === "rejected"
              ? "bg-red-50 text-[#DC2626]"
              : "bg-amber-50 text-[#F59E0B]"
          }`}
        >
          {row.original.status}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Aksi",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSelected(row.original)}
            className="px-2.5 py-1 rounded-lg border border-[#E5E7EB] hover:bg-slate-50 text-xs font-semibold text-[#122E53] flex items-center gap-1"
          >
            <Eye className="w-3.5 h-3.5" />
            Detail
          </button>
          <button
            onClick={() => updateStatus(row.original.id, "active")}
            className="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#16A34A] hover:bg-emerald-100 text-xs font-semibold flex items-center gap-1"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Aktifkan
          </button>
          <button
            onClick={() => updateStatus(row.original.id, "inactive")}
            className="px-2.5 py-1 rounded-lg bg-red-50 text-[#DC2626] hover:bg-red-100 text-xs font-semibold flex items-center gap-1"
          >
            <XCircle className="w-3.5 h-3.5" />
            Nonaktifkan
          </button>
        </div>
      ),
    },
  ];

  const selectedStore = selected
    ? Array.isArray(selected.seller_stores)
      ? selected.seller_stores[0]
      : selected.seller_stores
    : null;

  return (
    <div className="space-y-5 w-full">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">
          Manajemen Penjual & UMKM
        </h1>
        <p className="text-sm text-[#64748B]">
          Verifikasi pendaftaran penjual dan kelola status toko Pasar Desa.
        </p>
      </div>

      <DataTable
        data={sellers}
        columns={columns}
        loading={loading}
        searchPlaceholder="Cari nama penjual atau toko..."
      />

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#111827]">
                Detail Penjual & Toko
              </h2>
              <button onClick={() => setSelected(null)}>
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
            <div className="bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl p-4 text-xs space-y-1.5">
              <p>
                <span className="text-[#64748B]">Pemilik:</span>{" "}
                <b>{selected.profiles?.full_name}</b>
              </p>
              <p>
                <span className="text-[#64748B]">Email / HP:</span>{" "}
                {selected.profiles?.email} • {selected.profiles?.phone}
              </p>
              <p>
                <span className="text-[#64748B]">No. KTP:</span>{" "}
                {selected.ktp_number || "-"}
              </p>
              <p>
                <span className="text-[#64748B]">Nama Toko:</span>{" "}
                <b>{selectedStore?.name || "-"}</b>
              </p>
              <p>
                <span className="text-[#64748B]">Alamat Toko:</span>{" "}
                {selectedStore?.address || selected.profiles?.address || "-"}
              </p>
              <p>
                <span className="text-[#64748B]">Deskripsi:</span>{" "}
                {selectedStore?.description || "-"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
