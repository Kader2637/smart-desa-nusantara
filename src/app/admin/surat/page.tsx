"use client";

import React, { useEffect, useState } from "react";
import { DataTable, type ColumnDef } from "@/components/DataTable";
import { Eye, CheckCircle2, XCircle, Printer, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";

export default function ManajemenSuratPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [letters, setLetters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");

  const loadLetters = async () => {
    setLoading(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("letters")
      .select("*, letter_categories(name, code), letter_documents(*)")
      .order("created_at", { ascending: false });
    if (data) setLetters(data);
    setLoading(false);
  };

  useEffect(() => {
    loadLetters();
  }, []);

  const updateStatus = async (letter: any, status: string, reason?: string) => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const payload: any = { status };
    if (status === "diverifikasi") {
      payload.verified_by = user?.id;
      payload.verified_at = new Date().toISOString();
    }
    if (status === "disetujui" || status === "selesai") {
      payload.approved_by = user?.id;
      payload.approved_at = new Date().toISOString();
      if (!letter.letter_number) {
        payload.letter_number = `470/${Math.floor(100 + Math.random() * 899)}/DS-NUS/${new Date().getFullYear()}`;
      }
      if (status === "selesai") {
        payload.completed_at = new Date().toISOString();
      }
    }
    if (status === "ditolak" && reason) {
      payload.rejection_reason = reason;
    }

    const { error } = await supabase
      .from("letters")
      .update(payload)
      .eq("id", letter.id);

    if (error) {
      showToast(error.message, "error");
      return;
    }
    showToast(`Status surat diubah menjadi ${status}`, "success");
    setSelected(null);
    setRejectReason("");
    loadLetters();
  };

  const generatePdf = (l: any) => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`
      <html><head><title>${l.registration_number}</title></head>
      <body style="font-family: Arial, sans-serif; padding: 40px; max-width: 720px; margin: auto;">
        <div style="text-align: center; border-bottom: 3px double #000; padding-bottom: 14px; margin-bottom: 24px;">
          <h2 style="margin:0;">PEMERINTAH KABUPATEN NUSANTARA</h2>
          <h3 style="margin:4px 0;">KEPALA DESA NUSANTARA</h3>
          <p style="margin:0; font-size: 12px;">Jl. Raya Balai Desa No. 01, Desa Nusantara</p>
        </div>
        <h3 style="text-align: center; text-decoration: underline; margin-bottom: 4px;">
          ${l.letter_categories?.name?.toUpperCase() || "SURAT KETERANGAN"}
        </h3>
        <p style="text-align: center; font-size: 13px; margin-top: 0;">
          Nomor: ${l.letter_number || l.registration_number}
        </p>
        <p style="margin-top: 24px;">Yang bertanda tangan di bawah ini Kepala Desa Nusantara menerangkan bahwa:</p>
        <table style="margin: 16px 0; font-size: 14px; line-height: 1.8;">
          <tr><td style="width: 150px;">Nama Lengkap</td><td>: <b>${l.applicant_name}</b></td></tr>
          <tr><td>NIK</td><td>: ${l.applicant_nik}</td></tr>
          <tr><td>Alamat</td><td>: ${l.applicant_address || "-"}</td></tr>
          <tr><td>Keperluan</td><td>: ${l.purpose}</td></tr>
        </table>
        <p>Demikian surat keterangan ini dibuat dengan sebenarnya untuk dapat dipergunakan sebagaimana mestinya.</p>
        <div style="margin-top: 48px; text-align: right;">
          <p>Desa Nusantara, ${new Date().toLocaleDateString("id-ID")}</p>
          <p style="margin-top: 60px; font-weight: bold;">H. Ahmad Suryadi, S.Sos</p>
        </div>
        <script>window.print();</script>
      </body></html>
    `);
    w.document.close();
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "registration_number",
      header: "No. Registrasi",
      cell: ({ row }) => (
        <div>
          <p className="font-bold text-[#122E53]">
            {row.original.registration_number}
          </p>
          <p className="text-xs text-[#64748B]">
            {formatDateTime(row.original.created_at)}
          </p>
        </div>
      ),
    },
    {
      accessorKey: "applicant_name",
      header: "Pemohon",
      cell: ({ row }) => (
        <div>
          <p className="font-semibold text-[#111827]">
            {row.original.applicant_name}
          </p>
          <p className="text-xs text-[#64748B]">NIK: {row.original.applicant_nik}</p>
        </div>
      ),
    },
    {
      accessorKey: "letter_categories.name",
      header: "Jenis Surat",
      cell: ({ row }) => row.original.letter_categories?.name || "-",
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
            row.original.status === "selesai" || row.original.status === "disetujui"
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
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setSelected(row.original)}
            className="px-2.5 py-1 rounded-lg border border-[#E5E7EB] hover:bg-slate-50 text-xs font-semibold text-[#122E53] flex items-center gap-1"
          >
            <Eye className="w-3.5 h-3.5" />
            Proses
          </button>
          <button
            onClick={() => generatePdf(row.original)}
            className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-slate-50 text-[#64748B]"
            title="Cetak PDF"
          >
            <Printer className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">
          Manajemen Surat Online
        </h1>
        <p className="text-sm text-[#64748B]">
          Verifikasi berkas, setujui pengajuan, dan terbitkan surat resmi desa.
        </p>
      </div>

      <DataTable
        data={letters}
        columns={columns}
        loading={loading}
        searchPlaceholder="Cari nomor registrasi atau nama pemohon..."
      />

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-lg p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-[#111827]">
                Detail Pengajuan {selected.registration_number}
              </h2>
              <button onClick={() => setSelected(null)}>
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>

            <div className="bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl p-4 text-xs space-y-1.5">
              <p>
                <span className="text-[#64748B]">Jenis Surat:</span>{" "}
                <b>{selected.letter_categories?.name}</b>
              </p>
              <p>
                <span className="text-[#64748B]">Pemohon:</span>{" "}
                <b>{selected.applicant_name}</b> ({selected.applicant_nik})
              </p>
              <p>
                <span className="text-[#64748B]">Keperluan:</span>{" "}
                {selected.purpose}
              </p>
              {selected.letter_documents?.length > 0 && (
                <p className="pt-1">
                  <span className="text-[#64748B]">Dokumen:</span>{" "}
                  <a
                    href={selected.letter_documents[0].file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#2563EB] underline font-semibold"
                  >
                    Lihat Berkas Lampiran
                  </a>
                </p>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => updateStatus(selected, "diverifikasi")}
                className="px-3 py-2 text-xs font-semibold rounded-xl bg-blue-50 text-[#2563EB]"
              >
                Tandai Diverifikasi
              </button>
              <button
                onClick={() => updateStatus(selected, "diproses")}
                className="px-3 py-2 text-xs font-semibold rounded-xl bg-amber-50 text-[#F59E0B]"
              >
                Sedang Diproses
              </button>
              <button
                onClick={() => updateStatus(selected, "selesai")}
                className="px-3 py-2 text-xs font-semibold rounded-xl bg-[#16A34A] text-white flex items-center gap-1"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Setujui & Terbitkan
              </button>
            </div>

            <div className="pt-2 border-t border-[#E5E7EB] space-y-2">
              <input
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Alasan penolakan (jika ditolak)..."
                className="w-full px-3 py-2 text-xs border border-[#E5E7EB] rounded-xl"
              />
              <button
                onClick={() => updateStatus(selected, "ditolak", rejectReason)}
                className="px-3 py-2 text-xs font-semibold rounded-xl bg-red-50 text-[#DC2626] flex items-center gap-1"
              >
                <XCircle className="w-3.5 h-3.5" />
                Tolak Pengajuan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
