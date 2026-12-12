"use client";

import React, { useEffect, useState } from "react";
import { DataTable, type ColumnDef } from "@/components/DataTable";
import { Eye, CheckCircle2, XCircle, Printer, X, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDateTime } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";

const escapeHtml = (value: unknown) =>
  String(value ?? "-").replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });

function getLetterObjectPath(document: {
  file_path?: string | null;
  file_url?: string | null;
}) {
  if (document.file_path) return document.file_path;
  if (!document.file_url) throw new Error("Lokasi lampiran tidak tersedia.");

  let url: URL;
  try {
    url = new URL(document.file_url);
  } catch {
    throw new Error("URL lampiran lama tidak valid.");
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl || url.origin !== new URL(supabaseUrl).origin) {
    throw new Error("URL lampiran tidak berasal dari penyimpanan desa.");
  }

  const marker = "/storage/v1/object/public/letters/";
  const signedMarker = "/storage/v1/object/sign/letters/";
  const pathStart = url.pathname.startsWith(marker)
    ? marker.length
    : url.pathname.startsWith(signedMarker)
      ? signedMarker.length
      : 0;
  if (!pathStart) throw new Error("Lokasi lampiran lama tidak dikenali.");

  let objectPath: string;
  try {
    objectPath = decodeURIComponent(url.pathname.slice(pathStart));
  } catch {
    throw new Error("Path lampiran lama tidak valid.");
  }
  if (
    !objectPath ||
    objectPath.split("/").some((segment) => segment === "." || segment === "..")
  ) {
    throw new Error("Path lampiran lama tidak valid.");
  }
  return objectPath;
}

export default function ManajemenSuratPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [letters, setLetters] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [openingDocumentId, setOpeningDocumentId] = useState<string | null>(null);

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

  const openAttachment = async (document: {
    id: string;
    file_path?: string | null;
    file_url?: string | null;
  }, letter: { id: string; user_id: string }) => {
    const attachmentWindow = window.open("about:blank", "_blank");
    if (!attachmentWindow) {
      showToast("Izinkan pop-up untuk membuka lampiran.", "error");
      return;
    }

    setOpeningDocumentId(document.id);
    try {
      const objectPath = getLetterObjectPath(document);
      const [ownerId, objectName, ...extraSegments] = objectPath.split("/");
      if (
        ownerId !== letter.user_id ||
        !objectName?.startsWith(`${letter.id}.`) ||
        extraSegments.length > 0
      ) {
        throw new Error("Lampiran tidak cocok dengan pengajuan ini.");
      }
      const { data, error } = await createClient()
        .storage.from("letters")
        .createSignedUrl(objectPath, 120);
      if (error || !data?.signedUrl) {
        throw new Error(error?.message || "Gagal membuat tautan lampiran.");
      }
      attachmentWindow.location.href = data.signedUrl;
    } catch (error) {
      attachmentWindow.close();
      const message =
        error instanceof Error ? error.message : "Terjadi kesalahan saat membuka lampiran.";
      showToast(`Gagal membuka lampiran: ${message}`, "error");
    } finally {
      setOpeningDocumentId(null);
    }
  };

  const generatePdf = (l: any) => {
    const w = window.open("", "_blank");
    if (!w) {
      showToast("Izinkan pop-up untuk mencetak surat.", "error");
      return;
    }
    const date = new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "Asia/Jakarta",
    }).format(new Date());
    w.document.write(`
      <!doctype html>
      <html lang="id">
        <head>
          <meta charset="utf-8">
          <title>DEMO - ${escapeHtml(l.registration_number)}</title>
          <style>
            @page { size: A4; margin: 22mm 24mm 22mm; }
            * { box-sizing: border-box; }
            body { color: #111; font: 12pt/1.65 "Times New Roman", serif; margin: 0; }
            .demo { border: 2px solid #9a3412; color: #9a3412; font: bold 10pt/1.4 Arial, sans-serif; letter-spacing: .08em; padding: 8px; text-align: center; }
            .letterhead { border-bottom: 4px double #111; margin: 12px 0 24px; padding: 0 0 12px; text-align: center; }
            .letterhead h1 { font: bold 15pt/1.3 Arial, sans-serif; margin: 0; }
            .letterhead h2 { font: bold 13pt/1.3 Arial, sans-serif; margin: 4px 0; }
            .letterhead p { font: 10pt/1.4 Arial, sans-serif; margin: 2px 0; }
            .title { margin: 0; text-align: center; text-decoration: underline; text-transform: uppercase; }
            .number { margin: 2px 0 28px; text-align: center; }
            .body-copy { margin: 0 0 14px; text-align: justify; }
            table { border-collapse: collapse; margin: 14px 0 18px; width: 100%; }
            td { padding: 2px 0; vertical-align: top; }
            td:first-child { width: 34%; }
            .signing { margin: 30px 0 0 auto; text-align: center; width: 42%; }
            .signature-demo { border: 1px dashed #9a3412; margin: 10px auto 6px; padding: 4px; width: 220px; }
            .signature-demo img { display: block; filter: grayscale(1); height: 100px; margin: auto; object-fit: contain; opacity: .7; width: 200px; }
            @media print { .demo, .signature-demo { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
          </style>
        </head>
        <body>
          <div class="demo">DOKUMEN DEMO — SIMULASI — BUKAN TANDA TANGAN RESMI</div>
          <header class="letterhead">
            <h1>PEMERINTAH KABUPATEN NUSANTARA</h1>
            <h2>PEMERINTAH DESA NUSANTARA</h2>
            <p>Jl. Raya Balai Desa No. 01, Desa Nusantara</p>
          </header>
          <h1 class="title">${escapeHtml(l.letter_categories?.name || "Surat Keterangan")}</h1>
          <p class="number">Nomor: ${escapeHtml(l.letter_number || l.registration_number)}</p>
          <p class="body-copy">Data pemohon pada simulasi surat ini adalah sebagai berikut:</p>
          <table>
            <tr><td>Nama Lengkap</td><td>: <strong>${escapeHtml(l.applicant_name)}</strong></td></tr>
            <tr><td>NIK</td><td>: ${escapeHtml(l.applicant_nik)}</td></tr>
            <tr><td>Alamat</td><td>: ${escapeHtml(l.applicant_address)}</td></tr>
            <tr><td>Keperluan</td><td>: ${escapeHtml(l.purpose)}</td></tr>
          </table>
          <p class="body-copy">Tampilan ini hanya contoh tata letak untuk keperluan simulasi dan tidak berlaku sebagai surat resmi.</p>
          <div class="signing">
            <p>Desa Nusantara, ${escapeHtml(date)}</p>
            <div class="signature-demo">
              <img src="${window.location.origin}/images/ttd.png" alt="Gambar dummy untuk simulasi, bukan tanda tangan resmi">
            </div>
          </div>
          <script>window.addEventListener("load", () => window.print(), { once: true });</script>
        </body>
      </html>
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
            title="Cetak Dokumen DEMO"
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
          Verifikasi berkas, proses pengajuan, dan tinjau dokumen cetak DEMO.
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
                <div className="pt-1">
                  <span className="text-[#64748B]">Dokumen:</span>{" "}
                  <button
                    type="button"
                    onClick={() =>
                      openAttachment(selected.letter_documents[0], selected)
                    }
                    disabled={openingDocumentId === selected.letter_documents[0].id}
                    className="text-[#2563EB] underline font-semibold disabled:opacity-60"
                  >
                    {openingDocumentId === selected.letter_documents[0].id ? (
                      <span className="inline-flex items-center gap-1">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Membuka berkas...
                      </span>
                    ) : (
                      "Lihat Berkas Lampiran"
                    )}
                  </button>
                </div>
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
