"use client";

import React, { useEffect, useState } from "react";
import { DataTable, type ColumnDef } from "@/components/DataTable";
import { Plus, CheckCircle2, Edit2, Trash2, X, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUIStore } from "@/store/ui-store";

interface Warga {
  id: string;
  full_name: string;
  nik: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  rt: string | null;
  rw: string | null;
  dusun: string | null;
  status: string;
  is_verified: boolean;
}

export default function ManajemenWargaPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [data, setData] = useState<Warga[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Warga | null>(null);
  const [form, setForm] = useState({
    full_name: "",
    nik: "",
    phone: "",
    email: "",
    address: "",
    rt: "",
    rw: "",
    dusun: "",
    status: "active",
    is_verified: true,
    password: "Password123!",
  });

  const loadWarga = async () => {
    setLoading(true);
    const supabase = createClient();
    const { data: rows } = await supabase
      .from("profiles")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (rows) setData(rows);
    setLoading(false);
  };

  useEffect(() => {
    loadWarga();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({
      full_name: "",
      nik: "",
      phone: "",
      email: "",
      address: "",
      rt: "",
      rw: "",
      dusun: "",
      status: "active",
      is_verified: true,
      password: "Password123!",
    });
    setModalOpen(true);
  };

  const openEdit = (w: Warga) => {
    setEditing(w);
    setForm({
      full_name: w.full_name,
      nik: w.nik || "",
      phone: w.phone || "",
      email: w.email || "",
      address: w.address || "",
      rt: w.rt || "",
      rw: w.rw || "",
      dusun: w.dusun || "",
      status: w.status,
      is_verified: w.is_verified,
      password: "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();

    if (editing) {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: form.full_name,
          nik: form.nik || null,
          phone: form.phone || null,
          address: form.address || null,
          rt: form.rt || null,
          rw: form.rw || null,
          dusun: form.dusun || null,
          status: form.status,
          is_verified: form.is_verified,
        })
        .eq("id", editing.id);

      if (error) {
        showToast(error.message, "error");
        return;
      }
      showToast("Data warga berhasil diperbarui", "success");
    } else {
      const { error } = await supabase.auth.signUp({
        email: form.email.trim(),
        password: form.password || "Password123!",
        options: {
          data: {
            full_name: form.full_name,
            nik: form.nik,
            phone: form.phone,
            address: form.address,
            rt: form.rt,
            rw: form.rw,
            dusun: form.dusun,
            is_verified: form.is_verified,
            role: "warga",
          },
        },
      });
      if (error) {
        showToast(error.message, "error");
        return;
      }
      showToast("Warga baru berhasil ditambahkan", "success");
    }

    setModalOpen(false);
    loadWarga();
  };

  const toggleVerify = async (w: Warga) => {
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ is_verified: !w.is_verified })
      .eq("id", w.id);
    if (!error) {
      showToast(
        !w.is_verified ? "Akun warga diverifikasi" : "Verifikasi dicabut",
        "info"
      );
      loadWarga();
    }
  };

  const handleDelete = async (w: Warga) => {
    if (!confirm(`Hapus data warga ${w.full_name}?`)) return;
    const supabase = createClient();
    const { error } = await supabase
      .from("profiles")
      .update({ deleted_at: new Date().toISOString(), status: "inactive" })
      .eq("id", w.id);
    if (!error) {
      showToast("Warga berhasil dinonaktifkan", "success");
      loadWarga();
    }
  };

  const filteredData =
    statusFilter === "all"
      ? data
      : data.filter((d) => d.status === statusFilter);

  const columns: ColumnDef<Warga>[] = [
    {
      accessorKey: "full_name",
      header: "Nama Warga",
      cell: ({ row }) => (
        <div>
          <p className="font-semibold text-[#111827]">
            {row.original.full_name}
          </p>
          <p className="text-xs text-[#64748B]">{row.original.email}</p>
        </div>
      ),
    },
    { accessorKey: "nik", header: "NIK", cell: ({ row }) => row.original.nik || "-" },
    { accessorKey: "phone", header: "Telepon", cell: ({ row }) => row.original.phone || "-" },
    {
      accessorKey: "dusun",
      header: "Wilayah",
      cell: ({ row }) => (
        <span className="text-xs text-[#64748B]">
          {row.original.dusun || "-"} (RT {row.original.rt || "-"}/RW{" "}
          {row.original.rw || "-"})
        </span>
      ),
    },
    {
      accessorKey: "is_verified",
      header: "Verifikasi",
      cell: ({ row }) => (
        <button
          onClick={() => toggleVerify(row.original)}
          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
            row.original.is_verified
              ? "bg-emerald-50 text-[#16A34A]"
              : "bg-amber-50 text-[#F59E0B]"
          }`}
        >
          <CheckCircle2 className="w-3 h-3" />
          {row.original.is_verified ? "Terverifikasi" : "Belum"}
        </button>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
            row.original.status === "active"
              ? "bg-blue-50 text-[#2563EB]"
              : "bg-slate-100 text-[#64748B]"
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
            onClick={() => openEdit(row.original)}
            className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-slate-50 text-[#122E53]"
            title="Edit"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleDelete(row.original)}
            className="p-1.5 rounded-lg border border-[#E5E7EB] hover:bg-red-50 text-[#DC2626]"
            title="Hapus"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">Manajemen Warga</h1>
          <p className="text-sm text-[#64748B]">
            Kelola data kependudukan, verifikasi akun, dan status warga desa.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2.5 bg-[#122E53] hover:bg-[#1B3D68] text-white text-sm font-semibold rounded-xl flex items-center gap-2 self-start"
        >
          <Plus className="w-4 h-4" />
          Tambah Warga
        </button>
      </div>

      <DataTable
        data={filteredData}
        columns={columns}
        loading={loading}
        searchPlaceholder="Cari nama, NIK, atau telepon..."
        rightSlot={
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-[#E5E7EB] rounded-xl bg-white"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        }
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-lg p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-[#111827] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#122E53]" />
                {editing ? "Edit Data Warga" : "Tambah Warga Baru"}
              </h2>
              <button onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#111827]">
                    Nama Lengkap
                  </label>
                  <input
                    required
                    value={form.full_name}
                    onChange={(e) =>
                      setForm({ ...form, full_name: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#111827]">
                    NIK (16 Digit)
                  </label>
                  <input
                    maxLength={16}
                    value={form.nik}
                    onChange={(e) => setForm({ ...form, nik: e.target.value })}
                    className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-[#111827]">
                    Email
                  </label>
                  <input
                    type="email"
                    required={!editing}
                    disabled={!!editing}
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-[#111827]">
                    No. Telepon
                  </label>
                  <input
                    value={form.phone}
                    onChange={(e) =>
                      setForm({ ...form, phone: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold text-[#111827]">
                  Alamat
                </label>
                <input
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <input
                  placeholder="RT"
                  value={form.rt}
                  onChange={(e) => setForm({ ...form, rt: e.target.value })}
                  className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
                <input
                  placeholder="RW"
                  value={form.rw}
                  onChange={(e) => setForm({ ...form, rw: e.target.value })}
                  className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
                <input
                  placeholder="Dusun"
                  value={form.dusun}
                  onChange={(e) => setForm({ ...form, dusun: e.target.value })}
                  className="px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold border border-[#E5E7EB] rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold bg-[#122E53] text-white rounded-xl"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
