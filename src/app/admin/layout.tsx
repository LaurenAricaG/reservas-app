import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/utils/permissions.utils";
import DashboardLayoutClient from "@/components/layout/DashboardLayoutClient";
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

  const [cookieStore, openShift, pendingWebBookingsCount] = await Promise.all([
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
  ]);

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
        pendingWebBookingsCount={canViewBookings ? pendingWebBookingsCount : null}
      >
        {children}
      </DashboardLayoutClient>
    </ErrorBoundary>
  );
}
