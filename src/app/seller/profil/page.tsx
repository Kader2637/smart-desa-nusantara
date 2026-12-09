"use client";

import React, { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUIStore } from "@/store/ui-store";

export default function SellerProfilTokoPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [store, setStore] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data: seller } = await supabase
        .from("sellers")
        .select("seller_stores(*)")
        .eq("user_id", user.id)
        .single();
      const s = Array.isArray(seller?.seller_stores)
        ? seller.seller_stores[0]
        : seller?.seller_stores;
      if (s) setStore(s);
    };
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store) return;
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("seller_stores")
      .update({
        name: store.name,
        description: store.description,
        address: store.address,
        phone: store.phone,
      })
      .eq("id", store.id);
    setSaving(false);
    if (error) return showToast(error.message, "error");
    showToast("Profil toko berhasil diperbarui", "success");
  };

  if (!store) {
    return <div className="p-6 text-sm text-[#64748B]">Memuat profil toko...</div>;
  }

  return (
    <div className="space-y-5 w-full">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">Profil Toko</h1>
        <p className="text-sm text-[#64748B]">
          Kelola identitas toko UMKM Anda di Pasar Desa Nusantara.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4 shadow-2xs"
      >
        <div>
          <label className="text-xs font-semibold">Nama Toko</label>
          <input
            value={store.name || ""}
            onChange={(e) => setStore({ ...store, name: e.target.value })}
            className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">No. Telepon Toko</label>
          <input
            value={store.phone || ""}
            onChange={(e) => setStore({ ...store, phone: e.target.value })}
            className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Alamat Toko</label>
          <input
            value={store.address || ""}
            onChange={(e) => setStore({ ...store, address: e.target.value })}
            className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
        </div>
        <div>
          <label className="text-xs font-semibold">Deskripsi Toko</label>
          <textarea
            rows={3}
            value={store.description || ""}
            onChange={(e) =>
              setStore({ ...store, description: e.target.value })
            }
            className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 bg-[#122E53] text-white text-sm font-semibold rounded-xl flex items-center gap-2"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Simpan Profil Toko
        </button>
      </form>
    </div>
  );
}
