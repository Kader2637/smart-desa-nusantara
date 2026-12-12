import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  canKepalaDesaAccessRoute,
  hasFullAdminAccess,
} from "@/lib/role-access";
import { getRoleNames } from "@/lib/roles";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isLoginPage = pathname.startsWith("/login");

  if (!user && !isLoginPage) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user) {
    const { data: rolesData } = await supabase
      .from("user_roles")
      .select("roles(name)")
      .eq("user_id", user.id);

    const roleNames = getRoleNames(rolesData);

    const hasFullAdmin = hasFullAdminAccess(roleNames);
    const isKepalaDesa = roleNames.includes("kepala_desa");
    const isAdmin = hasFullAdmin || isKepalaDesa;
    const isSeller = roleNames.includes("penjual");

    // Warga cannot access admin dashboard
    if (!isAdmin && !isSeller && !isLoginPage) {
      const url = request.nextUrl.clone();
      url.pathname = "/login";
      url.searchParams.set("error", "unauthorized");
      return NextResponse.redirect(url);
    }

    if (isLoginPage && (isAdmin || isSeller)) {
      const url = request.nextUrl.clone();
      url.pathname = isAdmin ? "/admin" : "/seller";
      return NextResponse.redirect(url);
    }

    // Enforce RBAC route isolation
    if (pathname.startsWith("/admin") && !isAdmin) {
      const url = request.nextUrl.clone();
      url.pathname = isSeller ? "/seller" : "/login";
      return NextResponse.redirect(url);
    }

    if (
      pathname.startsWith("/admin") &&
      isKepalaDesa &&
      !hasFullAdmin &&
      !canKepalaDesaAccessRoute(pathname)
    ) {
      const url = request.nextUrl.clone();
      url.pathname = "/admin";
      return NextResponse.redirect(url);
    }

    if (pathname === "/") {
      const url = request.nextUrl.clone();
      url.pathname = isAdmin ? "/admin" : "/seller";
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}
