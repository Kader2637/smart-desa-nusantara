"use client";

import React, { useEffect, useState } from "react";
import { FileSpreadsheet, Printer } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils";

export default function SellerLaporanPage() {
  const [orders, setOrders] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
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
          .select("*")
          .eq("store_id", storeId);
        if (data) setOrders(data);
      }
    };
    load();
  }, []);

  const totalRevenue = orders
    .filter((o) => o.order_status !== "cancelled")
    .reduce((sum, o) => sum + Number(o.total_amount), 0);

  const exportCsv = () => {
    if (orders.length === 0) return;
    const headers = ["order_number", "total_amount", "payment_method", "order_status", "created_at"];
    const rows = [
      headers.join(","),
      ...orders.map((o) => headers.map((h) => JSON.stringify(o[h] ?? "")).join(",")),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "laporan-penjualan-toko.csv";
    a.click();
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">Laporan Penjualan</h1>
        <p className="text-sm text-[#64748B]">
          Ringkasan omzet dan ekspor laporan penjualan toko Anda.
        </p>
      </div>

      <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div>
          <p className="text-xs text-[#64748B] font-medium">
            Total Pendapatan Toko ({orders.length} transaksi)
          </p>
          <p className="text-2xl font-bold text-[#111827] mt-1">
            {formatRupiah(totalRevenue)}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="px-4 py-2 border border-[#E5E7EB] rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            PDF
          </button>
          <button
            onClick={exportCsv}
            className="px-4 py-2 bg-[#122E53] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Export Excel
          </button>
        </div>
      </div>
    </div>
  );
}
