export const KEPALA_DESA_ADMIN_ROUTES = [
  "/admin",
  "/admin/surat",
  "/admin/aspirasi",
  "/admin/berita",
  "/admin/laporan",
] as const;

export function hasFullAdminAccess(roleNames: string[]): boolean {
  return roleNames.includes("super_admin") || roleNames.includes("admin_desa");
}

export function canKepalaDesaAccessRoute(pathname: string): boolean {
  return KEPALA_DESA_ADMIN_ROUTES.some((route) =>
    route === "/admin"
      ? pathname === route
      : pathname === route || pathname.startsWith(`${route}/`)
  );
}
