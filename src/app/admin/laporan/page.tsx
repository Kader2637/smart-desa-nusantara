"use client";

import React, { useEffect, useState } from "react";
import { FileSpreadsheet, Printer } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/utils";

export default function ManajemenLaporanPage() {
  const [summary, setSummary] = useState({
    warga: 0,
    surat: 0,
    aspirasi: 0,
    pesanan: 0,
    omzet: 0,
  });

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const [wRes, lRes, aRes, oRes] = await Promise.all([
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("letters").select("id", { count: "exact", head: true }),
        supabase.from("aspirations").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("total_amount"),
      ]);
      const orders = oRes.data || [];
      const omzet = orders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
      setSummary({
        warga: wRes.count || 0,
        surat: lRes.count || 0,
        aspirasi: aRes.count || 0,
        pesanan: orders.length,
        omzet,
      });
    };
    load();
  }, []);

  const exportCsv = async (tableName: string, filename: string) => {
    const supabase = createClient();
    const { data } = await supabase.from(tableName).select("*").limit(500);
    if (!data || data.length === 0) return;

    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(","),
      ...data.map((row) =>
        headers
          .map((h) => JSON.stringify((row as any)[h] ?? ""))
          .join(",")
      ),
    ];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${filename}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const reports = [
    { title: "Laporan Data Warga", desc: `${summary.warga} warga terdaftar`, table: "profiles", file: "laporan-warga" },
    { title: "Laporan Surat Online", desc: `${summary.surat} pengajuan surat`, table: "letters", file: "laporan-surat" },
    { title: "Laporan Aspirasi Warga", desc: `${summary.aspirasi} laporan masuk`, table: "aspirations", file: "laporan-aspirasi" },
    { title: "Laporan Transaksi Pasar Desa", desc: `${summary.pesanan} pesanan • Omzet ${formatRupiah(summary.omzet)}`, table: "orders", file: "laporan-penjualan" },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">
            Manajemen Laporan
          </h1>
          <p className="text-sm text-[#64748B]">
            Unduh rekapitulasi data operasional desa dalam format Excel (CSV) atau PDF.
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="px-4 py-2.5 border border-[#E5E7EB] bg-white hover:bg-slate-50 text-sm font-semibold rounded-xl flex items-center gap-2"
        >
          <Printer className="w-4 h-4 text-[#122E53]" />
          Cetak / PDF
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((r) => (
          <div
            key={r.table}
            className="bg-white border border-[#E5E7EB] rounded-2xl p-5 flex items-center justify-between shadow-2xs"
          >
            <div>
              <h2 className="text-sm font-bold text-[#111827]">{r.title}</h2>
              <p className="text-xs text-[#64748B] mt-1">{r.desc}</p>
            </div>
            <button
              onClick={() => exportCsv(r.table, r.file)}
              className="px-3.5 py-2 bg-[#122E53] hover:bg-[#1B3D68] text-white text-xs font-semibold rounded-xl flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export Excel
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
