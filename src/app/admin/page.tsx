"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Store,
  Package,
  ShoppingBag,
  Clock,
  FileText,
  MessageSquareWarning,
  Newspaper,
  ArrowUpRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime, formatRupiah } from "@/lib/utils";

export default function AdminOverviewPage() {
  const [stats, setStats] = useState({
    warga: 0,
    penjual: 0,
    produk: 0,
    pesanan: 0,
    pesananPending: 0,
    suratBaru: 0,
    aspirasiMasuk: 0,
    beritaPublished: 0,
  });
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [recentLetters, setRecentLetters] = useState<any[]>([]);
  const [chartData, setChartData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      const supabase = createClient();
      const [
        wargaRes,
        penjualRes,
        produkRes,
        ordersRes,
        lettersRes,
        aspRes,
        newsRes,
      ] = await Promise.all([
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .is("deleted_at", null),
        supabase
          .from("sellers")
          .select("id", { count: "exact", head: true })
          .eq("status", "active"),
        supabase
          .from("products")
          .select("id", { count: "exact", head: true })
          .is("deleted_at", null),
        supabase
          .from("orders")
          .select("id, order_number, total_amount, order_status, created_at, profiles(full_name)")
          .order("created_at", { ascending: false }),
        supabase
          .from("letters")
          .select("id, registration_number, applicant_name, status, created_at, letter_categories(name)")
          .order("created_at", { ascending: false }),
        supabase
          .from("aspirations")
          .select("id, status", { count: "exact" }),
        supabase
          .from("news")
          .select("id", { count: "exact", head: true })
          .eq("status", "published"),
      ]);

      const orders = ordersRes.data || [];
      const letters = lettersRes.data || [];
      const aspirations = aspRes.data || [];

      setStats({
        warga: wargaRes.count || 0,
        penjual: penjualRes.count || 0,
        produk: produkRes.count || 0,
        pesanan: orders.length,
        pesananPending: orders.filter((o) => o.order_status === "pending").length,
        suratBaru: letters.filter((l) => l.status === "menunggu").length,
        aspirasiMasuk: aspirations.filter((a) => a.status === "baru").length,
        beritaPublished: newsRes.count || 0,
      });

      setRecentOrders(orders.slice(0, 5));
      setRecentLetters(letters.slice(0, 5));

      setChartData([
        { name: "Surat", jumlah: letters.length, selesai: letters.filter((l) => l.status === "selesai").length },
        { name: "Pesanan", jumlah: orders.length, selesai: orders.filter((o) => o.order_status === "completed").length },
        { name: "Aspirasi", jumlah: aspirations.length, selesai: aspirations.filter((a) => a.status === "selesai").length },
        { name: "Produk", jumlah: produkRes.count || 0, selesai: produkRes.count || 0 },
      ]);

      setLoading(false);
    };
    loadDashboard();
  }, []);

  const cards = [
    { label: "Total Warga Terdaftar", value: stats.warga, icon: Users, color: "text-white bg-[#122E53]", accent: "border-t-4 border-t-[#122E53]", href: "/admin/warga" },
    { label: "Penjual Aktif", value: stats.penjual, icon: Store, color: "text-white bg-[#16A34A]", accent: "border-t-4 border-t-[#16A34A]", href: "/admin/penjual" },
    { label: "Total Produk", value: stats.produk, icon: Package, color: "text-white bg-[#4F46E5]", accent: "border-t-4 border-t-[#4F46E5]", href: "/admin/marketplace" },
    { label: "Total Pesanan", value: stats.pesanan, icon: ShoppingBag, color: "text-white bg-[#0284C7]", accent: "border-t-4 border-t-[#0284C7]", href: "/admin/marketplace" },
    { label: "Pesanan Menunggu", value: stats.pesananPending, icon: Clock, color: "text-white bg-[#F59E0B]", accent: "border-t-4 border-t-[#F59E0B]", href: "/admin/marketplace" },
    { label: "Pengajuan Surat Baru", value: stats.suratBaru, icon: FileText, color: "text-white bg-[#2563EB]", accent: "border-t-4 border-t-[#2563EB]", href: "/admin/surat" },
    { label: "Aspirasi Masuk", value: stats.aspirasiMasuk, icon: MessageSquareWarning, color: "text-white bg-[#DC2626]", accent: "border-t-4 border-t-[#DC2626]", href: "/admin/aspirasi" },
    { label: "Berita Dipublikasikan", value: stats.beritaPublished, icon: Newspaper, color: "text-white bg-[#7C3AED]", accent: "border-t-4 border-t-[#7C3AED]", href: "/admin/berita" },
  ];

  const monthlyTrend = [
    { bulan: "Jul", warga: 18, pesanan: 24, surat: 12 },
    { bulan: "Agu", warga: 26, pesanan: 35, surat: 19 },
    { bulan: "Sep", warga: 34, pesanan: 41, surat: 22 },
    { bulan: "Okt", warga: 45, pesanan: 58, surat: 28 },
    { bulan: "Nov", warga: 59, pesanan: 72, surat: 35 },
    { bulan: "Des", warga: Math.max(64, stats.warga), pesanan: Math.max(80, stats.pesanan), surat: Math.max(40, stats.suratBaru) },
  ];

  return (
    <div className="space-y-6 w-full">
      <div className="bg-gradient-to-r from-[#122E53] to-[#1E4E8C] rounded-2xl p-5 text-white shadow-sm">
        <h1 className="text-xl font-bold">
          Dashboard Operasional Desa Nusantara
        </h1>
        <p className="text-sm text-blue-100/90 mt-0.5">
          Ringkasan data kependudukan, layanan surat, aspirasi, dan Pasar Desa Nusantara.
        </p>
      </div>

      {/* 8 Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              href={c.href}
              className={`bg-white border border-[#E5E7EB] ${c.accent} rounded-2xl p-5 hover:shadow-md transition-all shadow-2xs flex items-start justify-between`}
            >
              <div>
                <p className="text-xs font-semibold text-[#64748B]">{c.label}</p>
                <p className="text-2xl font-extrabold text-[#111827] mt-1.5">
                  {loading ? "—" : c.value}
                </p>
              </div>
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-xs ${c.color}`}
              >
                <Icon className="w-5 h-5" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Recharts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 shadow-2xs">
          <h2 className="text-sm font-bold text-[#111827] mb-1">
            Pertumbuhan Layanan & Transaksi
          </h2>
          <p className="text-xs text-[#64748B] mb-4">
            Tren bulanan warga terdaftar, pesanan, dan pengajuan surat
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="bulan" tick={{ fontSize: 12, fill: "#64748B" }} />
                <YAxis tick={{ fontSize: 12, fill: "#64748B" }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="pesanan"
                  name="Pesanan"
                  stroke="#122E53"
                  fill="#122E53"
                  fillOpacity={0.12}
                />
                <Area
                  type="monotone"
                  dataKey="surat"
                  name="Surat"
                  stroke="#2563EB"
                  fill="#2563EB"
                  fillOpacity={0.08}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 shadow-2xs">
          <h2 className="text-sm font-bold text-[#111827] mb-1">
            Statistik Operasional Real-Time
          </h2>
          <p className="text-xs text-[#64748B] mb-4">
            Perbandingan total data masuk dan selesai diproses
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748B" }} />
                <YAxis tick={{ fontSize: 12, fill: "#64748B" }} />
                <Tooltip />
                <Bar dataKey="jumlah" name="Total" fill="#122E53" radius={[6, 6, 0, 0]} />
                <Bar dataKey="selesai" name="Selesai" fill="#16A34A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Tables */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#111827]">
              Pengajuan Surat Terbaru
            </h2>
            <Link
              href="/admin/surat"
              className="text-xs font-semibold text-[#122E53] flex items-center gap-1 hover:underline"
            >
              Kelola <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentLetters.length === 0 ? (
            <p className="text-xs text-[#64748B] py-6 text-center">
              Belum ada pengajuan surat.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {recentLetters.map((l) => (
                <div key={l.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#111827]">
                      {l.applicant_name} — {l.letter_categories?.name}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {l.registration_number} • {formatDateTime(l.created_at)}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-[#122E53] capitalize">
                    {l.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-2xl p-5 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-[#111827]">
              Pesanan Pasar Desa Terbaru
            </h2>
            <Link
              href="/admin/marketplace"
              className="text-xs font-semibold text-[#122E53] flex items-center gap-1 hover:underline"
            >
              Kelola <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-xs text-[#64748B] py-6 text-center">
              Belum ada pesanan masuk.
            </p>
          ) : (
            <div className="divide-y divide-[#E5E7EB]">
              {recentOrders.map((o) => (
                <div key={o.id} className="py-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-[#111827]">
                      {o.order_number} • {o.profiles?.full_name || "Warga"}
                    </p>
                    <p className="text-[11px] text-[#64748B]">
                      {formatRupiah(Number(o.total_amount))} •{" "}
                      {formatDateTime(o.created_at)}
                    </p>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 capitalize">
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
