"use client";

import React, { useEffect, useState } from "react";
import { DataTable, type ColumnDef } from "@/components/DataTable";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime, formatRupiah } from "@/lib/utils";

export default function SellerRiwayatPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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
          .select("*, profiles(full_name)")
          .eq("store_id", storeId)
          .in("order_status", ["completed", "delivered"])
          .order("created_at", { ascending: false });
        if (data) setOrders(data);
      }
      setLoading(false);
    };
    load();
  }, []);

  const columns: ColumnDef<any>[] = [
    { accessorKey: "order_number", header: "No. Pesanan" },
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
      accessorKey: "created_at",
      header: "Tanggal",
      cell: ({ row }) => formatDateTime(row.original.created_at),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">Riwayat Penjualan</h1>
        <p className="text-sm text-[#64748B]">
          Daftar transaksi toko yang telah selesai.
        </p>
      </div>
      <DataTable
        data={orders}
        columns={columns}
        loading={loading}
        emptyMessage="Belum ada penjualan selesai."
      />
    </div>
  );
}
