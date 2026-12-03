import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/utils/permissions.utils";
import DashboardLayoutClient, {
  type HeaderNotificationItem,
} from "@/components/layout/DashboardLayoutClient";
import ErrorBoundary from "@/components/error/ErrorBoundary";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const permissions = session.user.permissions ?? [];
  const userRole = session.user.role || "";

  const canViewCash = hasPermission(
    permissions,
    ["cash:read", "cash:open", "cash:close"],
    userRole,
  );
  const canViewBookings = hasPermission(
    permissions,
    ["bookings:read", "bookings:create", "bookings:update"],
    userRole,
  );
  const canViewStays = hasPermission(
    permissions,
    ["stays:read", "stays:checkout"],
    userRole,
  );
  const canViewRooms = hasPermission(
    permissions,
    ["rooms:read", "rooms:clean"],
    userRole,
  );
  const canViewProducts = hasPermission(
    permissions,
    ["products:read", "products:edit"],
    userRole,
  );

  const now = new Date();

  const [
    cookieStore,
    openShift,
    pendingWebBookingsCount,
    overdueStaysCount,
    cleaningRoomsCount,
    lowStockProductsCount,
    hotelConfig,
  ] = await Promise.all([
    cookies(),
    canViewCash
      ? prisma.cashShift.findFirst({
          where: { status: "OPEN" },
          select: {
            id: true,
            initialCash: true,
            user: { select: { name: true } },
            payments: {
              where: { method: "CASH" },
              select: { amount: true },
            },
          },
        })
      : Promise.resolve(null),
    canViewBookings
      ? prisma.booking.count({
          where: { origin: "WEB", status: "PENDING" },
        })
      : Promise.resolve(0),
    canViewStays
      ? prisma.stay.count({
          where: { status: "ACTIVE", expectedCheckOut: { lt: now } },
        })
      : Promise.resolve(0),
    canViewRooms
      ? prisma.room.count({
          where: { deletedAt: null, status: "CLEANING" },
        })
      : Promise.resolve(0),
    canViewProducts
      ? prisma.product.count({
          where: { deletedAt: null, isActive: true, stock: { lte: 5 } },
        })
      : Promise.resolve(0),
    prisma.hotelConfig.findFirst({
      orderBy: { id: "asc" },
      select: { name: true, logoUrl: true },
    }),
  ]);

  const notifications: HeaderNotificationItem[] = [];

  if (canViewBookings && pendingWebBookingsCount > 0) {
    notifications.push({
      id: "web-bookings",
      title: "Reservas web por confirmar",
      description: `${pendingWebBookingsCount} ${
        pendingWebBookingsCount === 1
          ? "solicitud pendiente desde el portal"
          : "solicitudes pendientes desde el portal"
      }`,
      count: pendingWebBookingsCount,
      href: "/admin/reservas?origin=WEB&status=PENDING",
      tone: "brand",
    });
  }

  if (canViewStays && overdueStaysCount > 0) {
    notifications.push({
      id: "overdue-stays",
      title: "Salidas vencidas",
      description: `${overdueStaysCount} ${
        overdueStaysCount === 1
          ? "estadía superó su hora de Check-Out"
          : "estadías superaron su hora de Check-Out"
      }`,
      count: overdueStaysCount,
      href: "/admin/check-out",
      tone: "danger",
    });
  }

  if (canViewRooms && cleaningRoomsCount > 0) {
    notifications.push({
      id: "cleaning-rooms",
      title: "Habitaciones en limpieza",
      description: `${cleaningRoomsCount} ${
        cleaningRoomsCount === 1
          ? "habitación pendiente de aseo"
          : "habitaciones pendientes de aseo"
      }`,
      count: cleaningRoomsCount,
      href: "/admin/habitaciones?status=CLEANING",
      tone: "info",
    });
  }

  if (canViewProducts && lowStockProductsCount > 0) {
    notifications.push({
      id: "low-stock",
      title: "Stock bajo en frigobar",
      description: `${lowStockProductsCount} ${
        lowStockProductsCount === 1
          ? "producto con 5 o menos unidades"
          : "productos con 5 o menos unidades"
      }`,
      count: lowStockProductsCount,
      href: "/admin/productos",
      tone: "warning",
    });
  }

  const initialCollapsed =
    cookieStore.get("sidebar_collapsed")?.value === "true";

  const headerCashShift = canViewCash
    ? openShift
      ? {
          isOpen: true,
          shiftId: openShift.id,
          openedByName: openShift.user.name,
          expectedCash:
            Math.round(
              (Number(openShift.initialCash) +
                openShift.payments.reduce((acc, p) => acc + Number(p.amount), 0) +
                Number.EPSILON) *
                100,
            ) / 100,
        }
      : {
          isOpen: false,
          shiftId: null,
          openedByName: null,
          expectedCash: 0,
        }
    : null;

  return (
    <ErrorBoundary variant="full" title="Error en el Panel de Administración">
      <DashboardLayoutClient
        initialCollapsed={initialCollapsed}
        userName={session.user.name || session.user.username || "Usuario"}
        userEmail={session.user.email || ""}
        userRole={userRole}
        userPermissions={permissions}
        headerCashShift={headerCashShift}
        notifications={notifications}
        hotelName={hotelConfig?.name || "Hotel Party"}
        hotelLogoUrl={hotelConfig?.logoUrl || null}
      >
        {children}
      </DashboardLayoutClient>
    </ErrorBoundary>
  );
}
