"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  Package,
  AlertTriangle,
  ArrowUpRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime, formatRupiah } from "@/lib/utils";

export default function SellerDashboardPage() {
  const [store, setStore] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadSellerData = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: seller } = await supabase
        .from("sellers")
        .select("id, seller_stores(*)")
        .eq("user_id", user.id)
        .single();

      const myStore = Array.isArray(seller?.seller_stores)
        ? seller.seller_stores[0]
        : seller?.seller_stores;

      if (myStore) {
        setStore(myStore);
        const [ordRes, prodRes] = await Promise.all([
          supabase
            .from("orders")
            .select("*, profiles(full_name)")
            .eq("store_id", myStore.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("products")
            .select("*")
            .eq("store_id", myStore.id)
            .is("deleted_at", null),
        ]);
        if (ordRes.data) setOrders(ordRes.data);
        if (prodRes.data) setProducts(prodRes.data);
      }
      setLoading(false);
    };
    loadSellerData();
  }, []);

  const totalSales = orders
    .filter((o) => o.order_status !== "cancelled")
    .reduce((acc, o) => acc + Number(o.total_amount), 0);
  const newOrders = orders.filter((o) => o.order_status === "pending").length;
  const processingOrders = orders.filter((o) =>
    ["confirmed", "processing", "shipped"].includes(o.order_status)
  ).length;
  const activeProducts = products.filter((p) => p.status === "active").length;
  const lowStock = products.filter((p) => p.stock <= 10).length;

  const salesChart = [
    { hari: "Sen", penjualan: 250000 },
    { hari: "Sel", penjualan: 420000 },
    { hari: "Rab", penjualan: 310000 },
    { hari: "Kam", penjualan: 580000 },
    { hari: "Jum", penjualan: 490000 },
    { hari: "Sab", penjualan: 720000 },
    { hari: "Min", penjualan: Math.max(350000, totalSales) },
  ];

  const cards = [
    { label: "Total Penjualan", value: formatRupiah(totalSales), icon: TrendingUp, color: "bg-[#16A34A] text-white", accent: "border-t-4 border-t-[#16A34A]" },
    { label: "Pesanan Baru", value: newOrders, icon: ShoppingBag, color: "bg-[#2563EB] text-white", accent: "border-t-4 border-t-[#2563EB]" },
    { label: "Pesanan Diproses", value: processingOrders, icon: Clock, color: "bg-[#F59E0B] text-white", accent: "border-t-4 border-t-[#F59E0B]" },
    { label: "Produk Aktif", value: activeProducts, icon: Package, color: "bg-[#4F46E5] text-white", accent: "border-t-4 border-t-[#4F46E5]" },
    { label: "Stok Menipis", value: lowStock, icon: AlertTriangle, color: "bg-[#DC2626] text-white", accent: "border-t-4 border-t-[#DC2626]" },
  ];

  return (
    <div className="space-y-6 w-full">
      <div className="bg-gradient-to-r from-[#122E53] to-[#1E4E8C] rounded-2xl p-5 text-white shadow-sm">
        <h1 className="text-xl font-bold">
          Dashboard Toko {store?.name || "UMKM"}
        </h1>
        <p className="text-sm text-blue-100/90 mt-0.5">
          Pantau penjualan, stok produk, dan pesanan masuk dari warga desa.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className={`bg-white border border-[#E5E7EB] ${c.accent} rounded-2xl p-4 shadow-2xs flex items-start justify-between`}
            >
              <div>
                <p className="text-xs font-medium text-[#64748B]">{c.label}</p>
                <p className="text-lg font-bold text-[#111827] mt-1">
                  {loading ? "—" : c.value}
                </p>
              </div>
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${c.color}`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-[#E5E7EB] rounded-2xl p-5 shadow-2xs">
          <h2 className="text-sm font-bold text-[#111827] mb-4">
            Grafik Penjualan Mingguan
          </h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="hari" tick={{ fontSize: 12, fill: "#64748B" }} />
                <YAxis tick={{ fontSize: 12, fill: "#64748B" }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="penjualan"
                  stroke="#122E53"
                  fill="#122E53"
                  fillOpacity={0.12}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#111827]">
              Pesanan Terbaru
            </h2>
            <Link
              href="/seller/pesanan"
              className="text-xs font-semibold text-[#122E53] flex items-center gap-1 hover:underline"
            >
              Semua <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {orders.length === 0 ? (
            <p className="text-xs text-[#64748B] py-8 text-center">
              Belum ada pesanan masuk.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#111827]">
                      {o.order_number}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {formatRupiah(Number(o.total_amount))} •{" "}
                      {formatDateTime(o.created_at)}
                    </p>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-[#122E53] capitalize">
                    {o.order_status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
