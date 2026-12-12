"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ShieldCheck,
  Loader2,
  Eye,
  EyeOff,
  AlertTriangle,
  FileText,
  ShoppingBag,
  Users,
  ArrowRight,
  Lock,
  Mail,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { getRoleNames } from "@/lib/roles";
import { useUIStore } from "@/store/ui-store";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");
  const showToast = useUIStore((s) => s.showToast);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        showToast("Email atau kata sandi salah", "error");
        setLoading(false);
        return;
      }

      const { data: rolesData } = await supabase
        .from("user_roles")
        .select("roles(name)")
        .eq("user_id", data.user.id);

      const roleNames = getRoleNames(rolesData);

      if (roleNames.includes("super_admin")) {
        showToast("Berhasil masuk sebagai Super Admin", "success");
        router.push("/admin");
        router.refresh();
      } else if (
        roleNames.includes("admin_desa") ||
        roleNames.includes("kepala_desa")
      ) {
        showToast(
          roleNames.includes("kepala_desa")
            ? "Berhasil masuk sebagai Kepala Desa"
            : "Berhasil masuk sebagai Admin Desa",
          "success"
        );
        router.push("/admin");
        router.refresh();
      } else if (roleNames.includes("penjual")) {
        showToast("Berhasil masuk ke Portal Penjual", "success");
        router.push("/seller");
        router.refresh();
      } else {
        await supabase.auth.signOut();
        showToast(
          "Akses ditolak: Akun Warga hanya dapat menggunakan Aplikasi Warga.",
          "error"
        );
        setLoading(false);
      }
    } catch {
      showToast("Terjadi kesalahan saat masuk", "error");
      setLoading(false);
    }
  };

  const fillAdmin = () => {
    setEmail("admin@smartdesanusantara.id");
    setPassword("Password123!");
  };

  const fillSeller = () => {
    setEmail("penjual@smartdesanusantara.id");
    setPassword("Password123!");
  };

  const fillKepalaDesa = () => {
    setEmail("kepaladesa@smartdesanusantara.id");
    setPassword("Password123!");
  };

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-12 bg-[#F1F5F9]">
      {/* Left Visual Panel with Village Background */}
      <div className="hidden lg:flex lg:col-span-7 relative overflow-hidden bg-[#122E53] text-white p-12 flex-col justify-between">
        <img
          src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1400&q=80"
          alt="Lanskap Desa Nusantara"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#122E53]/95 via-[#122E53]/80 to-[#1E4E8C]/75" />

        {/* Decorative subtle glow */}
        <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-blue-400/20 blur-3xl" />

        {/* Top Brand */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shadow-lg">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-lg font-extrabold tracking-tight">
              Smart Desa Nusantara
            </p>
            <p className="text-xs text-blue-200">
              Sistem Manajemen Terpadu Pemerintah Desa & UMKM
            </p>
          </div>
        </div>

        {/* Center Hero Copy & Feature Pills */}
        <div className="relative z-10 max-w-xl space-y-6">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-semibold text-blue-100">
            Platform Digital Desa Modern
          </span>
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            Kelola Administrasi Desa & Ekonomi Warga dalam Satu Portal.
          </h2>
          <p className="text-sm text-blue-100/85 leading-relaxed">
            Terhubung langsung secara real-time dengan aplikasi mobile warga
            untuk verifikasi surat online, penanganan aspirasi, kabar desa,
            serta transaksi Pasar Desa UMKM.
          </p>

          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4">
              <Users className="w-5 h-5 text-blue-200 mb-2" />
              <p className="text-xs font-bold">Data Kependudukan</p>
              <p className="text-[11px] text-blue-100/75 mt-0.5">
                Verifikasi & profil warga terpusat
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4">
              <FileText className="w-5 h-5 text-emerald-300 mb-2" />
              <p className="text-xs font-bold">Surat Online</p>
              <p className="text-[11px] text-blue-100/75 mt-0.5">
                Terbitkan surat resmi otomatis
              </p>
            </div>
            <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4">
              <ShoppingBag className="w-5 h-5 text-amber-300 mb-2" />
              <p className="text-xs font-bold">Pasar Desa UMKM</p>
              <p className="text-[11px] text-blue-100/75 mt-0.5">
                Kelola produk & pesanan warga
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 text-xs text-blue-200/80 flex items-center justify-between">
          <span>© {new Date().getFullYear()} Pemerintah Desa Nusantara</span>
          <span>Portal Admin & Penjual • Light SaaS</span>
        </div>
      </div>

      {/* Right Login Card Panel */}
      <div className="lg:col-span-5 relative flex items-center justify-center p-6 sm:p-10 bg-gradient-to-br from-[#F8FAFC] via-[#EEF3F9] to-[#E2E8F0]">
        {/* Mobile background banner accent */}
        <div className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-3xl shadow-[0_20px_50px_-15px_rgba(18,46,83,0.15)] p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-11 h-11 rounded-2xl bg-[#122E53] text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-extrabold text-[#111827]">
                Selamat Datang
              </h1>
              <p className="text-xs text-[#64748B]">
                Masuk ke Dashboard Admin Desa atau Penjual UMKM
              </p>
            </div>
          </div>

          {errorParam === "unauthorized" && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs text-[#DC2626]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                Akun Warga tidak memiliki akses ke Dashboard Admin / Penjual.
              </span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                Email Akun
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@smartdesanusantara.id"
                  required
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-[#E5E7EB] rounded-xl bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#122E53]/15 focus:border-[#122E53] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#111827] mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan kata sandi"
                  required
                  className="w-full pl-10 pr-10 py-2.5 text-sm border border-[#E5E7EB] rounded-xl bg-[#F8FAFC] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#122E53]/15 focus:border-[#122E53] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#111827]"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#122E53] hover:bg-[#1B3D68] text-white text-sm font-semibold rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>Masuk ke Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#E5E7EB]">
            <p className="text-[11px] font-semibold text-[#64748B] mb-2.5">
              Akun Demo Pengujian Cepat:
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={fillAdmin}
                className="py-2 px-2 text-xs font-semibold border border-[#E5E7EB] bg-[#F8FAFC] hover:bg-blue-50 hover:border-[#122E53]/30 hover:text-[#122E53] rounded-xl text-[#111827] transition-colors"
              >
                Admin Desa
              </button>
              <button
                type="button"
                onClick={fillKepalaDesa}
                className="py-2 px-2 text-xs font-semibold border border-[#E5E7EB] bg-[#F8FAFC] hover:bg-amber-50 hover:border-amber-300 hover:text-amber-800 rounded-xl text-[#111827] transition-colors"
              >
                Kepala Desa
              </button>
              <button
                type="button"
                onClick={fillSeller}
                className="py-2 px-2 text-xs font-semibold border border-[#E5E7EB] bg-[#F8FAFC] hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700 rounded-xl text-[#111827] transition-colors"
              >
                Penjual UMKM
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Memuat...</div>}>
      <LoginFormContent />
    </Suspense>
  );
}
