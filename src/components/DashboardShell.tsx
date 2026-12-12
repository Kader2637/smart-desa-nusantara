"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Store,
  ShoppingBag,
  FileText,
  MessageSquareWarning,
  Newspaper,
  Image as ImageIcon,
  MessageCircle,
  BarChart3,
  Settings,
  Package,
  PlusCircle,
  Tags,
  ClipboardList,
  History,
  Bell,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  LogOut,
  ChevronDown,
  ShieldCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  hasFullAdminAccess,
  KEPALA_DESA_ADMIN_ROUTES,
} from "@/lib/role-access";
import { getRoleNames } from "@/lib/roles";
import { useUIStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
}

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Manajemen Warga", href: "/admin/warga", icon: Users },
  { label: "Manajemen Penjual", href: "/admin/penjual", icon: Store },
  { label: "Pasar & Pesanan", href: "/admin/marketplace", icon: ShoppingBag },
  { label: "Surat Online", href: "/admin/surat", icon: FileText },
  { label: "Aspirasi Warga", href: "/admin/aspirasi", icon: MessageSquareWarning },
  { label: "Kabar Desa", href: "/admin/berita", icon: Newspaper },
  { label: "Manajemen Banner", href: "/admin/banner", icon: ImageIcon },
  { label: "Chat Layanan", href: "/admin/chat", icon: MessageCircle },
  { label: "Laporan", href: "/admin/laporan", icon: BarChart3 },
  { label: "Pengaturan", href: "/admin/pengaturan", icon: Settings },
];

const SELLER_NAV: NavItem[] = [
  { label: "Dashboard", href: "/seller", icon: LayoutDashboard },
  { label: "Produk Saya", href: "/seller/produk", icon: Package },
  { label: "Tambah Produk", href: "/seller/produk/tambah", icon: PlusCircle },
  { label: "Kategori", href: "/seller/kategori", icon: Tags },
  { label: "Pesanan", href: "/seller/pesanan", icon: ClipboardList },
  { label: "Riwayat Penjualan", href: "/seller/riwayat", icon: History },
  { label: "Laporan", href: "/seller/laporan", icon: BarChart3 },
  { label: "Profil Toko", href: "/seller/profil", icon: Store },
];

export function DashboardShell({
  roleType,
  children,
}: {
  roleType: "admin" | "seller";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { sidebarCollapsed, toggleSidebar } = useUIStore();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [userProfile, setUserProfile] = useState<{
    full_name: string;
    email: string;
  } | null>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [globalSearch, setGlobalSearch] = useState("");
  const [activeRoleLabel, setActiveRoleLabel] = useState(
    roleType === "admin" ? "Admin Desa" : "Penjual UMKM"
  );
  const [userRoleNames, setUserRoleNames] = useState<string[] | null>(null);
  const isFullAdmin = userRoleNames
    ? hasFullAdminAccess(userRoleNames)
    : false;
  const navItems =
    roleType === "admin"
      ? userRoleNames === null
        ? []
        : isFullAdmin
          ? ADMIN_NAV
          : userRoleNames.includes("kepala_desa")
            ? ADMIN_NAV.filter((item) =>
                KEPALA_DESA_ADMIN_ROUTES.some(
                  (route) => route === item.href
                )
              )
            : []
      : SELLER_NAV;

  useEffect(() => {
    const loadUser = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const [profRes, notifRes, rolesRes] = await Promise.all([
          supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", user.id)
            .single(),
          supabase
            .from("notifications")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false })
            .limit(5),
          supabase
            .from("user_roles")
            .select("roles(name)")
            .eq("user_id", user.id),
        ]);
        if (profRes.data) setUserProfile(profRes.data);
        if (notifRes.data) setNotifications(notifRes.data);
        const roleNames = getRoleNames(rolesRes.data);
        setUserRoleNames(roleNames);
        if (roleNames.includes("super_admin")) {
          setActiveRoleLabel("Super Admin");
        } else if (roleNames.includes("admin_desa")) {
          setActiveRoleLabel("Admin Desa");
        } else if (roleNames.includes("kepala_desa")) {
          setActiveRoleLabel("Kepala Desa");
        }
      }
    };
    loadUser();
  }, []);

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  // Breadcrumb calculation
  const segments = pathname.split("/").filter(Boolean);

  return (
    <div className="min-h-screen flex bg-[#F1F5F9] text-[#111827]">
      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* White Sidebar */}
      <aside
        className={cn(
          "fixed lg:sticky top-0 left-0 z-50 h-screen bg-white border-r border-[#E5E7EB] flex flex-col transition-all duration-200 shrink-0",
          sidebarCollapsed ? "lg:w-[72px]" : "lg:w-64",
          mobileOpen ? "translate-x-0 w-64" : "-translate-x-full lg:translate-x-0"
        )}
      >
        {/* Logo */}
        <div className="h-16 px-4 border-b border-[#E5E7EB] flex items-center justify-between">
          <Link
            href={roleType === "admin" ? "/admin" : "/seller"}
            className="flex items-center gap-2.5 overflow-hidden"
          >
            <div className="w-9 h-9 rounded-xl bg-[#122E53] text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="text-sm font-bold text-[#111827] truncate">
                  Smart Desa
                </p>
                <p className="text-[11px] font-medium text-[#64748B] truncate">
                  {roleType === "admin" ? activeRoleLabel : "Portal Penjual"}
                </p>
              </div>
            )}
          </Link>

          <button
            onClick={() => setMobileOpen(false)}
            className="lg:hidden text-[#64748B] hover:text-[#111827]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin" || item.href === "/seller"
                ? pathname === item.href
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={sidebarCollapsed ? item.label : undefined}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors",
                  active
                    ? "bg-[#122E53] text-white shadow-2xs"
                    : "text-[#64748B] hover:bg-slate-100 hover:text-[#111827]"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!sidebarCollapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Collapse Button */}
        <div className="hidden lg:flex p-3 border-t border-[#E5E7EB]">
          <button
            onClick={toggleSidebar}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-xs font-medium text-[#64748B] hover:bg-slate-100 hover:text-[#111827]"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <>
                <PanelLeftClose className="w-4 h-4" />
                <span>Tutup Sidebar</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-[#E5E7EB] px-4 lg:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 flex-1">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-[#E5E7EB] text-[#64748B]"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="relative w-full max-w-sm hidden sm:block">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Cari warga, surat, produk, atau pesanan..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#E5E7EB] rounded-xl focus:outline-none focus:border-[#122E53]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  setProfileOpen(false);
                }}
                className="w-9 h-9 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 flex items-center justify-center text-[#64748B] relative"
              >
                <Bell className="w-4 h-4" />
                {notifications.some((n) => !n.is_read) && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#DC2626] rounded-full" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-[#E5E7EB] rounded-2xl shadow-lg p-3 z-50">
                  <p className="text-xs font-bold text-[#111827] pb-2 border-b border-[#E5E7EB]">
                    Notifikasi Terbaru
                  </p>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-[#64748B] py-4 text-center">
                      Tidak ada notifikasi baru
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E5E7EB] max-h-60 overflow-y-auto">
                      {notifications.map((n) => (
                        <div key={n.id} className="py-2.5">
                          <p className="text-xs font-semibold text-[#111827]">
                            {n.title}
                          </p>
                          <p className="text-[11px] text-[#64748B] mt-0.5">
                            {n.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setProfileOpen(!profileOpen);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50"
              >
                <div className="w-7 h-7 rounded-lg bg-[#122E53] text-white text-xs font-bold flex items-center justify-center">
                  {userProfile?.full_name?.[0] || "A"}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-xs font-semibold text-[#111827] leading-none">
                    {userProfile?.full_name || "Pengguna"}
                  </p>
                  <p className="text-[10px] text-[#64748B] mt-0.5 capitalize">
                    {roleType === "admin" ? activeRoleLabel : "Penjual UMKM"}
                  </p>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#64748B]" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-52 bg-white border border-[#E5E7EB] rounded-2xl shadow-lg p-2 z-50">
                  <div className="px-3 py-2 border-b border-[#E5E7EB]">
                    <p className="text-xs font-bold text-[#111827] truncate">
                      {userProfile?.full_name}
                    </p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {userProfile?.email}
                    </p>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-full mt-1 flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[#DC2626] hover:bg-red-50 rounded-xl"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Keluar
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Breadcrumb & Main Content */}
        <main className="flex-1 p-4 lg:p-6 space-y-5">
          <div className="flex items-center gap-1.5 text-xs text-[#64748B] capitalize">
            {segments.map((seg, idx) => (
              <React.Fragment key={seg + idx}>
                {idx > 0 && <span>/</span>}
                <span
                  className={
                    idx === segments.length - 1
                      ? "font-semibold text-[#111827]"
                      : ""
                  }
                >
                  {seg.replace(/-/g, " ")}
                </span>
              </React.Fragment>
            ))}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
