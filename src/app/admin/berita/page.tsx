"use client";

import React, { useEffect, useState } from "react";
import { DataTable, type ColumnDef } from "@/components/DataTable";
import { Plus, Edit2, Trash2, X, Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatDate } from "@/lib/utils";
import { useUIStore } from "@/store/ui-store";

export default function ManajemenBeritaPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [news, setNews] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    title: "",
    category_id: "",
    excerpt: "",
    content: "",
    status: "published",
    thumbnail_url: "",
  });

  const loadData = async () => {
    setLoading(true);
    const supabase = createClient();
    const [nRes, cRes] = await Promise.all([
      supabase
        .from("news")
        .select("*, news_categories(name)")
        .is("deleted_at", null)
        .order("created_at", { ascending: false }),
      supabase.from("news_categories").select("*").order("name"),
    ]);
    if (nRes.data) setNews(nRes.data);
    if (cRes.data) {
      setCategories(cRes.data);
      if (cRes.data[0] && !form.category_id) {
        setForm((f) => ({ ...f, category_id: cRes.data[0].id }));
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let thumbUrl = form.thumbnail_url;
    if (file) {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("news")
        .upload(path, file, { upsert: true });
      if (!upErr) {
        thumbUrl = supabase.storage.from("news").getPublicUrl(path).data.publicUrl;
      }
    }

    const payload = {
      title: form.title,
      category_id: form.category_id || null,
      excerpt: form.excerpt || form.content.slice(0, 120),
      content: form.content,
      status: form.status,
      thumbnail_url: thumbUrl || null,
      published_at: form.status === "published" ? new Date().toISOString() : null,
      author_id: user?.id,
    };

    if (editing) {
      const { error } = await supabase
        .from("news")
        .update(payload)
        .eq("id", editing.id);
      if (error) return showToast(error.message, "error");
      showToast("Berita diperbarui", "success");
    } else {
      const slug = `${form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
      const { error } = await supabase.from("news").insert({ ...payload, slug });
      if (error) return showToast(error.message, "error");
      showToast("Berita dipublikasikan", "success");
    }

    setModalOpen(false);
    setFile(null);
    loadData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus berita ini?")) return;
    const supabase = createClient();
    await supabase
      .from("news")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);
    showToast("Berita dihapus", "success");
    loadData();
  };

  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "title",
      header: "Judul Berita",
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <img
            src={
              row.original.thumbnail_url ||
              "https://images.unsplash.com/photo-1577495508048-b635879837f1?w=200&q=80"
            }
            alt={row.original.title}
            className="w-12 h-9 rounded-lg object-cover bg-slate-100 shrink-0"
          />
          <div>
            <p className="font-semibold text-[#111827] line-clamp-1">
              {row.original.title}
            </p>
            <p className="text-xs text-[#64748B]">
              {row.original.news_categories?.name || "Umum"} •{" "}
              {formatDate(row.original.created_at)}
            </p>
          </div>
        </div>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span
          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
            row.original.status === "published"
              ? "bg-emerald-50 text-[#16A34A]"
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
            onClick={() => {
              setEditing(row.original);
              setForm({
                title: row.original.title,
                category_id: row.original.category_id || "",
                excerpt: row.original.excerpt || "",
                content: row.original.content,
                status: row.original.status,
                thumbnail_url: row.original.thumbnail_url || "",
              });
              setModalOpen(true);
            }}
            className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#122E53]"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => handleDelete(row.original.id)}
            className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#DC2626]"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">
            Manajemen Kabar Desa
          </h1>
          <p className="text-sm text-[#64748B]">
            Tulis dan publikasikan berita atau pengumuman resmi desa.
          </p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setForm({
              title: "",
              category_id: categories[0]?.id || "",
              excerpt: "",
              content: "",
              status: "published",
              thumbnail_url: "",
            });
            setModalOpen(true);
          }}
          className="px-4 py-2.5 bg-[#122E53] hover:bg-[#1B3D68] text-white text-sm font-semibold rounded-xl flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Tulis Berita
        </button>
      </div>

      <DataTable
        data={news}
        columns={columns}
        loading={loading}
        searchPlaceholder="Cari judul berita..."
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold">
                {editing ? "Edit Berita" : "Tulis Berita Baru"}
              </h2>
              <button onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <div>
                <label className="text-xs font-semibold">Judul Artikel</label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold">Kategori</label>
                  <select
                    value={form.category_id}
                    onChange={(e) =>
                      setForm({ ...form, category_id: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                    className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                  >
                    <option value="published">Publish</option>
                    <option value="draft">Draft</option>
                    <option value="scheduled">Jadwalkan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs font-semibold">Thumbnail</label>
                <label className="mt-1 border border-dashed border-[#E5E7EB] rounded-xl p-3 flex items-center gap-2 text-xs text-[#64748B] cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{file ? file.name : "Unggah thumbnail berita"}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
              <div>
                <label className="text-xs font-semibold">Isi Berita</label>
                <textarea
                  rows={5}
                  required
                  value={form.content}
                  onChange={(e) => setForm({ ...form, content: e.target.value })}
                  className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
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
                  Simpan Berita
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
