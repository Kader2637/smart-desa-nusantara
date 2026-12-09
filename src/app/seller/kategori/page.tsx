"use client";

import React, { useEffect, useState } from "react";
import { Tags } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function SellerKategoriPage() {
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    const load = async () => {
      const supabase = createClient();
      const { data } = await supabase
        .from("product_categories")
        .select("*")
        .eq("is_active", true)
        .order("name");
      if (data) setCategories(data);
    };
    load();
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-[#111827]">Kategori Produk</h1>
        <p className="text-sm text-[#64748B]">
          Daftar kategori produk yang tersedia di Pasar Desa Nusantara.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {categories.map((c) => (
          <div
            key={c.id}
            className="bg-white border border-[#E5E7EB] rounded-2xl p-5 shadow-2xs"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#122E53] flex items-center justify-center mb-3">
              <Tags className="w-5 h-5" />
            </div>
            <h2 className="text-sm font-bold text-[#111827]">{c.name}</h2>
            <p className="text-xs text-[#64748B] mt-1">
              {c.description || "Kategori produk UMKM desa"}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
