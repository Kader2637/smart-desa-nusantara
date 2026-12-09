"use client";

import React, { useEffect, useState } from "react";
import { DataTable, type ColumnDef } from "@/components/DataTable";
import { Eye, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime, formatRupiah } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";

export default function SellerPesananPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);

  const loadOrders = async () => {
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
        .from("orders")
        .select("*, profiles(full_name, phone), order_items(*)")
        .eq("store_id", storeId)
        .order("created_at", { ascending: false });
      if (data) setOrders(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const updateStatus = async (orderId: string, order_status: string) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("orders")
      .update({ order_status })
      .eq("id", orderId);
    if (error) return showToast(error.message, "error");
    showToast(`Status pesanan diubah ke ${order_status}`, "success");
    loadOrders();
  };

  const columns: ColumnDef<any>[] = [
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
      accessorKey: "order_status",
      header: "Status",
      cell: ({ row }) => (
        <select
          value={row.original.order_status}
          onChange={(e) => updateStatus(row.original.id, e.target.value)}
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
    {
      id: "actions",
      header: "Detail",
      cell: ({ row }) => (
        <button
          onClick={() => setSelected(row.original)}
          className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-slate-50 text-[#122E53]"
        >
          <Eye className="w-4 h-4" />
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">Pesanan Masuk</h1>
        <p className="text-sm text-[#64748B]">
          Konfirmasi pesanan dan perbarui status pengiriman ke pembeli.
        </p>
      </div>

      <DataTable
        data={orders}
        columns={columns}
        loading={loading}
        searchPlaceholder="Cari nomor pesanan atau pembeli..."
      />

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-md p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold">
                Detail {selected.order_number}
              </h2>
              <button onClick={() => setSelected(null)}>
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
            <div className="text-xs space-y-1 bg-[#F8FAFC] p-3 rounded-xl border border-[#E5E7EB]">
              <p>
                Pembeli: <b>{selected.profiles?.full_name}</b>
              </p>
              <p>
                Pengiriman: <b className="uppercase">{selected.delivery_method}</b>
              </p>
              <p>
                Alamat: {selected.shipping_address_snapshot?.address || "-"}
              </p>
              {selected.buyer_note && <p>Catatan: {selected.buyer_note}</p>}
            </div>
            <div className="divide-y divide-[#E5E7EB]">
              {selected.order_items?.map((item: any) => (
                <div
                  key={item.id}
                  className="py-2 flex justify-between text-xs"
                >
                  <span>
                    {item.product_name} ({item.quantity}x)
                  </span>
                  <b>{formatRupiah(Number(item.subtotal))}</b>
                </div>
              ))}
            </div>
            <div className="flex justify-between font-bold text-sm pt-2 border-t border-[#E5E7EB]">
              <span>Total</span>
              <span>{formatRupiah(Number(selected.total_amount))}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
