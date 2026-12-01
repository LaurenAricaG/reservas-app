import { auth } from "@/lib/auth";
import { hasPermission } from "@/utils/permissions.utils";
import { NextResponse } from "next/server";

export default auth((req) => {
  const isLoggedIn = !!req.auth;
  const { nextUrl } = req;
  const pathname = nextUrl.pathname;

  const isLogin = pathname.startsWith("/login");
  const isApiAuth = pathname.startsWith("/api/auth");
  const isAdminRoute = pathname.startsWith("/admin");

  // Permitir acceso libre a las peticiones internas de autenticación
  if (isApiAuth) {
    return NextResponse.next();
  }

  // Si ya inició sesión y va a /login, redirigir a dashboard /admin
  if (isLogin) {
    if (isLoggedIn) {
      return NextResponse.redirect(new URL("/admin", nextUrl));
    }
    return NextResponse.next();
  }

  // Si intenta acceder a una ruta de admin y no está logueado, redirigir a /login
  if (isAdminRoute) {
    if (!isLoggedIn) {
      let callbackUrl = pathname;
      if (nextUrl.search) {
        callbackUrl += nextUrl.search;
      }
      const encodedCallbackUrl = encodeURIComponent(callbackUrl);
      return NextResponse.redirect(
        new URL(`/login?callbackUrl=${encodedCallbackUrl}`, nextUrl),
      );
    }

    // Validación de permisos dentro de la zona de admin
    const userRole = req.auth?.user?.role;
    const userPermissions = (req.auth?.user?.permissions as string[]) ?? [];

    // Mapeo de rutas a permisos requeridos (cualquiera de la lista permite acceso)
    const routePermissions: { path: string; permissions: string[] }[] = [
      { path: "/admin/caja", permissions: ["cash:read", "cash:open", "cash:close"] },
      {
        path: "/admin/reservas",
        permissions: [
          "bookings:read",
          "bookings:create",
          "bookings:update",
          "bookings:cancel",
        ],
      },
      {
        path: "/admin/check-in",
        permissions: ["stays:read", "stays:checkin", "stays:add_extra"],
      },
      {
        path: "/admin/check-out",
        permissions: ["stays:read", "stays:checkout"],
      },
      {
        path: "/admin/huespedes",
        permissions: [
          "guests:read",
          "guests:create",
          "guests:edit",
          "guests:delete",
        ],
      },
      {
        path: "/admin/pisos",
        permissions: [
          "floors:read",
          "floors:create",
          "floors:edit",
          "floors:delete",
        ],
      },
      {
        path: "/admin/tipos-habitacion",
        permissions: [
          "room_types:read",
          "room_types:create",
          "room_types:edit",
          "room_types:delete",
        ],
      },
      {
        path: "/admin/habitaciones",
        permissions: [
          "rooms:read",
          "rooms:create",
          "rooms:edit",
          "rooms:delete",
          "rooms:clean",
        ],
      },
      {
        path: "/admin/categorias",
        permissions: [
          "categories:read",
          "categories:create",
          "categories:edit",
          "categories:delete",
        ],
      },
      {
        path: "/admin/productos",
        permissions: [
          "products:read",
          "products:create",
          "products:edit",
          "products:delete",
        ],
      },
      { path: "/admin/reportes", permissions: ["reports:read"] },
      {
        path: "/admin/usuarios",
        permissions: [
          "users:read",
          "users:create",
          "users:update",
          "users:delete",
        ],
      },
      {
        path: "/admin/roles",
        permissions: [
          "roles:read",
          "roles:create",
          "roles:update",
          "roles:delete",
        ],
      },
      { path: "/admin/auditoria", permissions: ["logs:read"] },
      {
        path: "/admin/configuracion",
        permissions: ["config:read", "config:update"],
      },
    ];

    for (const route of routePermissions) {
      if (
        pathname.startsWith(route.path) &&
        !hasPermission(userPermissions, route.permissions, userRole)
      ) {
        return NextResponse.redirect(new URL("/admin", nextUrl));
      }
    }
  }

  return NextResponse.next();
});

// Matcher para excluir archivos estáticos e imágenes del interceptor
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.svg|.*\\.pdf).*)",
  ],
};
