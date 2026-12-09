"use client";

import React, { useEffect, useState } from "react";
import { Save, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useUIStore } from "@/store/ui-store";

export default function PengaturanSistemPage() {
  const showToast = useUIStore((s) => s.showToast);
  const [settings, setSettings] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("village_settings")
        .select("*")
        .limit(1)
        .single();
      if (data) setSettings(data);
    };
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    const supabase = createClient();
    const { error } = await supabase
      .from("village_settings")
      .update({
        village_name: settings.village_name,
        district: settings.district,
        regency: settings.regency,
        province: settings.province,
        address: settings.address,
        phone: settings.phone,
        email: settings.email,
        head_of_village: settings.head_of_village,
        emergency_phone: settings.emergency_phone,
      })
      .eq("id", settings.id);
    setSaving(false);
    if (error) return showToast(error.message, "error");
    showToast("Pengaturan desa berhasil disimpan", "success");
  };

  if (!settings) {
    return <div className="p-6 text-sm text-[#64748B]">Memuat pengaturan...</div>;
  }

  return (
    <div className="space-y-5 w-full">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">
          Pengaturan Sistem & Identitas Desa
        </h1>
        <p className="text-sm text-[#64748B]">
          Konfigurasi profil desa, pejabat penandatangan surat, dan kontak darurat.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="bg-white border border-[#E5E7EB] rounded-2xl p-6 space-y-4 shadow-2xs"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold">Nama Desa</label>
            <input
              value={settings.village_name || ""}
              onChange={(e) =>
                setSettings({ ...settings, village_name: e.target.value })
              }
              className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Nama Kepala Desa</label>
            <input
              value={settings.head_of_village || ""}
              onChange={(e) =>
                setSettings({ ...settings, head_of_village: e.target.value })
              }
              className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Kecamatan</label>
            <input
              value={settings.district || ""}
              onChange={(e) =>
                setSettings({ ...settings, district: e.target.value })
              }
              className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Kabupaten</label>
            <input
              value={settings.regency || ""}
              onChange={(e) =>
                setSettings({ ...settings, regency: e.target.value })
              }
              className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Telepon Kantor</label>
            <input
              value={settings.phone || ""}
              onChange={(e) =>
                setSettings({ ...settings, phone: e.target.value })
              }
              className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>
          <div>
            <label className="text-xs font-semibold">Nomor Darurat</label>
            <input
              value={settings.emergency_phone || ""}
              onChange={(e) =>
                setSettings({ ...settings, emergency_phone: e.target.value })
              }
              className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold">Alamat Kantor Desa</label>
          <textarea
            rows={2}
            value={settings.address || ""}
            onChange={(e) =>
              setSettings({ ...settings, address: e.target.value })
            }
            className="w-full mt-1 px-3 py-2 text-sm border border-[#E5E7EB] rounded-xl"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 bg-[#122E53] hover:bg-[#1B3D68] text-white text-sm font-semibold rounded-xl flex items-center gap-2"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Simpan Pengaturan
          </button>
        </div>
      </form>
    </div>
  );
}
