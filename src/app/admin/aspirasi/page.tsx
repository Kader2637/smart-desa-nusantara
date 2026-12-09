"use client";

import React, { useEffect, useState } from "react";
import { DataTable, type ColumnDef } from "@/components/DataTable";
import { Eye, Send, X, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";

export default function ManajemenAspirasiPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [aspirations, setAspirations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [responseMsg, setResponseMsg] = useState("");
  const [newStatus, setNewStatus] = useState("diproses");

  const loadData = async () => {
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("aspirations")
      .select(
        "*, profiles(full_name), aspiration_categories(name), aspiration_attachments(file_url), aspiration_responses(*)"
      )
      .order("created_at", { ascending: false });
    if (data) setAspirations(data);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRespond = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    await supabase
      .from("aspirations")
      .update({ status: newStatus })
      .eq("id", selected.id);

    if (responseMsg.trim() && user) {
      await supabase.from("aspiration_responses").insert({
        aspiration_id: selected.id,
        responder_id: user.id,
        message: responseMsg.trim(),
        status_after: newStatus,
      });
    }

    showToast("Tanggapan & status aspirasi diperbarui", "success");
    setSelected(null);
    setResponseMsg("");
    loadData();
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "ticket_number",
      header: "Tiket",
      cell: ({ row }) => (
        <div>
          <p className="font-bold text-[#122E53]">{row.original.ticket_number}</p>
          <p className="text-xs text-[#64748B]">
            {formatDateTime(row.original.created_at)}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "title",
      header: "Laporan",
      cell: ({ row }) => (
        <div>
          <p className="font-semibold text-[#111827]">{row.original.title}</p>
          <p className="text-xs text-[#64748B]">
            {row.original.is_anonymous
              ? "Anonim"
              : row.original.profiles?.full_name || "Warga"}{" "}
            • {row.original.aspiration_categories?.name}
          </p>
        </div>
      ),
    },
    { accessorKey: "location_text", header: "Lokasi" },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
            row.original.status === "selesai"
              ? "bg-emerald-50 text-[#16A34A]"
              : row.original.status === "ditolak"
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
        <button
          onClick={() => {
            setSelected(row.original);
            setNewStatus(row.original.status);
          }}
          className="px-2.5 py-1 rounded-lg border border-[#E5E7EB] hover:bg-slate-50 text-xs font-semibold text-[#122E53] flex items-center gap-1"
        >
          <Eye className="w-3.5 h-3.5" />
          Tanggapi
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">
          Manajemen Aspirasi & Pengaduan
        </h1>
        <p className="text-sm text-[#64748B]">
          Tinjau laporan warga, perbarui status penanganan, dan berikan tanggapan resmi.
        </p>
      </div>

      <DataTable
        data={aspirations}
        columns={columns}
        loading={loading}
        searchPlaceholder="Cari tiket, judul, atau lokasi..."
      />

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#111827]">
                {selected.title} ({selected.ticket_number})
              </h2>
              <button onClick={() => setSelected(null)}>
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>

            <div className="bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl p-4 space-y-2 text-xs">
              <p className="text-[#111827]">{selected.description}</p>
              <p className="text-[#64748B] flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {selected.location_text}
              </p>
              {selected.aspiration_attachments?.[0]?.file_url && (
                <img
                  src={selected.aspiration_attachments[0].file_url}
                  alt="Bukti"
                  className="w-full h-40 object-cover rounded-xl mt-2"
                />
              )}
            </div>

            <form onSubmit={handleRespond} className="space-y-3">
              <div>
                <label className="text-xs font-semibold">Status Penanganan</label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                >
                  <option value="baru">Baru</option>
                  <option value="diverifikasi">Diverifikasi</option>
                  <option value="diproses">Diproses</option>
                  <option value="ditindaklanjuti">Ditindaklanjuti</option>
                  <option value="selesai">Selesai</option>
                  <option value="ditolak">Ditolak</option>
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold">Tanggapan Admin</label>
                <textarea
                  rows={3}
                  value={responseMsg}
                  onChange={(e) => setResponseMsg(e.target.value)}
                  placeholder="Tulis tanggapan atau tindak lanjut untuk warga..."
                  className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 text-xs font-semibold border border-[#E5E7EB] rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold bg-[#122E53] text-white rounded-xl flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  Simpan Tanggapan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
