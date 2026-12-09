"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, Upload, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUIStore } from "@/store/ui-store";

export default function ManajemenBannerPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [banners, setBanners] = useState<any[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    title: "",
    subtitle: "",
    sort_order: "1",
    is_active: true,
  });

  const load = async () => {
    const supabase = createClient();
    const { data } = await supabase
      .from("banners")
      .select("*")
      .order("sort_order", { ascending: true });
    if (data) setBanners(data);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    let imageUrl = "";
    if (file) {
      const ext = file.name.split(".").pop() || "jpg";
      const path = `${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("banners")
        .upload(path, file, { upsert: true });
      if (!upErr) {
        imageUrl = supabase.storage.from("banners").getPublicUrl(path).data.publicUrl;
      }
    }

    const { error } = await supabase.from("banners").insert({
      title: form.title,
      subtitle: form.subtitle,
      sort_order: Number(form.sort_order),
      is_active: form.is_active,
      image_url: imageUrl || null,
    });

    if (error) return showToast(error.message, "error");
    showToast("Banner berhasil ditambahkan", "success");
    setModalOpen(false);
    setFile(null);
    load();
  };

  const toggleActive = async (b: any) => {
    const supabase = createClient();
    await supabase
      .from("banners")
      .update({ is_active: !b.is_active })
      .eq("id", b.id);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Hapus banner ini?")) return;
    const supabase = createClient();
    await supabase.from("banners").delete().eq("id", id);
    showToast("Banner dihapus", "success");
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#111827]">Manajemen Banner</h1>
          <p className="text-sm text-[#64748B]">
            Atur banner informasi yang tampil di beranda Aplikasi Warga.
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="px-4 py-2.5 bg-[#122E53] text-white text-sm font-semibold rounded-xl flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Tambah Banner
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {banners.map((b) => (
          <div
            key={b.id}
            className="bg-white border border-[#E5E7EB] rounded-2xl overflow-hidden shadow-2xs flex flex-col"
          >
            <img
              src={
                b.image_url ||
                "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=600&q=80"
              }
              alt={b.title}
              className="w-full h-36 object-cover bg-slate-100"
            />
            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#64748B]">
                    Urutan #{b.sort_order}
                  </span>
                  <button
                    onClick={() => toggleActive(b)}
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      b.is_active
                        ? "bg-emerald-50 text-[#16A34A]"
                        : "bg-slate-100 text-[#64748B]"
                    }`}
                  >
                    {b.is_active ? "Aktif" : "Nonaktif"}
                  </button>
                </div>
                <h3 className="text-sm font-bold text-[#111827] mt-1">
                  {b.title}
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">{b.subtitle}</p>
              </div>
              <div className="pt-3 flex justify-end">
                <button
                  onClick={() => handleDelete(b.id)}
                  className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#DC2626] hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold">Tambah Banner</h2>
              <button onClick={() => setModalOpen(false)}>
                <X className="w-4 h-4 text-[#64748B]" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3">
              <input
                required
                placeholder="Judul Banner"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
              <input
                placeholder="Subjudul / Keterangan"
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
              <input
                type="number"
                placeholder="Urutan"
                value={form.sort_order}
                onChange={(e) =>
                  setForm({ ...form, sort_order: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
              />
              <label className="border border-dashed border-[#E5E7EB] rounded-xl p-3 flex items-center gap-2 text-xs text-[#64748B] cursor-pointer">
                <Upload className="w-4 h-4" />
                <span>{file ? file.name : "Pilih gambar banner"}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
              </label>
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
