import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { hasPermission } from "@/utils/permissions.utils";
import ReportsDashboard from "@/components/reports";
import type {
  DailyRevenueItem,
  PaymentMethodSummary,
  ReceiptTypeSummary,
  ReportsData,
  RoomTypeRevenueItem,
  ShiftReportItem,
  TopProductItem,
} from "@/types/reports";

interface ReportesPageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function toInputDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function resolveDateRange(
  fromParam: string | undefined,
  toParam: string | undefined,
  presetParam: string | undefined,
): { from: Date; to: Date; fromStr: string; toStr: string; preset: string } {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  if (fromParam && toParam) {
    const parsedFrom = new Date(`${fromParam}T00:00:00`);
    const parsedTo = new Date(`${toParam}T23:59:59.999`);
    if (
      !Number.isNaN(parsedFrom.getTime()) &&
      !Number.isNaN(parsedTo.getTime()) &&
      parsedFrom <= parsedTo
    ) {
      return {
        from: parsedFrom,
        to: parsedTo,
        fromStr: fromParam,
        toStr: toParam,
        preset: presetParam || "custom",
      };
    }
  }

  const preset = presetParam || "7d";
  let from = new Date(todayStart);

  if (preset === "today") {
    from = new Date(todayStart);
  } else if (preset === "30d") {
    from.setDate(from.getDate() - 29);
  } else if (preset === "month") {
    from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  } else {
    // 7d por defecto
    from.setDate(from.getDate() - 6);
  }

  return {
    from,
    to: todayEnd,
    fromStr: toInputDate(from),
    toStr: toInputDate(todayEnd),
    preset,
  };
}

const METHOD_META: Array<{
  method: PaymentMethodSummary["method"];
  label: string;
}> = [
  { method: "CASH", label: "Efectivo" },
  { method: "YAPE", label: "Yape" },
  { method: "PLIN", label: "Plin" },
  { method: "CARD", label: "Tarjeta" },
  { method: "TRANSFER", label: "Transferencia" },
];

const RECEIPT_META: Array<{
  receiptType: ReceiptTypeSummary["receiptType"];
  label: string;
}> = [
  { receiptType: "TICKET", label: "Ticket / Constancia" },
  { receiptType: "BOLETA", label: "Boleta de Venta" },
  { receiptType: "FACTURA", label: "Factura" },
];

export default async function ReportesPage(props: ReportesPageProps) {
  const session = await auth();
  const permissions = session?.user?.permissions ?? [];

  if (!hasPermission(permissions, ["reports:read"], session?.user?.role)) {
    redirect("/admin");
  }

  const searchParams = await props.searchParams;
  const fromParam =
    typeof searchParams.from === "string" ? searchParams.from : undefined;
  const toParam =
    typeof searchParams.to === "string" ? searchParams.to : undefined;
  const presetParam =
    typeof searchParams.preset === "string" ? searchParams.preset : undefined;

  const { from, to, fromStr, toStr, preset } = resolveDateRange(
    fromParam,
    toParam,
    presetParam,
  );

  const [
    paymentsDb,
    staysDb,
    bookingsDb,
    extrasDb,
    shiftsDb,
    totalRooms,
    occupiedRooms,
  ] = await Promise.all([
    prisma.payment.findMany({
      where: { createdAt: { gte: from, lte: to } },
      select: {
        id: true,
        amount: true,
        method: true,
        receiptType: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.stay.findMany({
      where: { checkInAt: { gte: from, lte: to }, status: { not: "CANCELLED" } },
      select: {
        id: true,
        totalAmount: true,
        room: { select: { roomType: { select: { name: true } } } },
      },
    }),
    prisma.booking.findMany({
      where: { createdAt: { gte: from, lte: to } },
      select: { id: true, origin: true, status: true },
    }),
    prisma.stayExtraCharge.findMany({
      where: { createdAt: { gte: from, lte: to } },
      select: { concept: true, quantity: true, totalPrice: true },
    }),
    prisma.cashShift.findMany({
      where: { openedAt: { gte: from, lte: to } },
      include: {
        user: { select: { name: true, username: true } },
        payments: { select: { amount: true, method: true } },
      },
      orderBy: { openedAt: "desc" },
    }),
    prisma.room.count({
      where: { deletedAt: null, status: { not: "MAINTENANCE" } },
    }),
    prisma.room.count({
      where: { deletedAt: null, status: "OCCUPIED" },
    }),
  ]);

  // 1. Ingresos totales y desglose por método de pago
  const totalRevenue = roundMoney(
    paymentsDb.reduce((acc, p) => acc + Number(p.amount), 0),
  );
  const paymentsCount = paymentsDb.length;
  const averageTicket =
    paymentsCount > 0 ? roundMoney(totalRevenue / paymentsCount) : 0;

  const methodTotals: Record<string, { amount: number; count: number }> = {};
  const receiptTotals: Record<string, { amount: number; count: number }> = {};
  const dailyMap = new Map<string, { amount: number; count: number }>();

  for (const p of paymentsDb) {
    const amt = Number(p.amount);

    if (!methodTotals[p.method]) methodTotals[p.method] = { amount: 0, count: 0 };
    methodTotals[p.method].amount = roundMoney(methodTotals[p.method].amount + amt);
    methodTotals[p.method].count++;

    if (!receiptTotals[p.receiptType]) {
      receiptTotals[p.receiptType] = { amount: 0, count: 0 };
    }
    receiptTotals[p.receiptType].amount = roundMoney(
      receiptTotals[p.receiptType].amount + amt,
    );
    receiptTotals[p.receiptType].count++;

    const key = toInputDate(p.createdAt);
    const prev = dailyMap.get(key) ?? { amount: 0, count: 0 };
    dailyMap.set(key, {
      amount: roundMoney(prev.amount + amt),
      count: prev.count + 1,
    });
  }

  const byPaymentMethod: PaymentMethodSummary[] = METHOD_META.map(
    ({ method, label }) => {
      const entry = methodTotals[method] ?? { amount: 0, count: 0 };
      return {
        method,
        label,
        amount: entry.amount,
        count: entry.count,
        percentage:
          totalRevenue > 0
            ? Math.round((Math.max(0, entry.amount) / totalRevenue) * 100)
            : 0,
      };
    },
  );

  const byReceiptType: ReceiptTypeSummary[] = RECEIPT_META.map(
    ({ receiptType, label }) => {
      const entry = receiptTotals[receiptType] ?? { amount: 0, count: 0 };
      return {
        receiptType,
        label,
        amount: entry.amount,
        count: entry.count,
      };
    },
  );

  // 2. Ingresos diarios ordenados cronológicamente
  const dailyRevenue: DailyRevenueItem[] = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, entry]) => {
      const d = new Date(`${dateKey}T12:00:00`);
      const label = new Intl.DateTimeFormat("es-PE", {
        day: "2-digit",
        month: "short",
      }).format(d);
      return {
        dateKey,
        label,
        amount: entry.amount,
        count: entry.count,
      };
    });

  // 3. Ingresos por tipo de habitación
  const roomTypeMap = new Map<string, { staysCount: number; revenue: number }>();
  let totalStayRevenue = 0;
  for (const s of staysDb) {
    const name = s.room.roomType.name;
    const amt = Number(s.totalAmount);
    totalStayRevenue = roundMoney(totalStayRevenue + amt);
    const prev = roomTypeMap.get(name) ?? { staysCount: 0, revenue: 0 };
    roomTypeMap.set(name, {
      staysCount: prev.staysCount + 1,
      revenue: roundMoney(prev.revenue + amt),
    });
  }

  const byRoomType: RoomTypeRevenueItem[] = Array.from(roomTypeMap.entries())
    .map(([roomTypeName, entry]) => ({
      roomTypeName,
      staysCount: entry.staysCount,
      revenue: entry.revenue,
      percentage:
        totalStayRevenue > 0
          ? Math.round((entry.revenue / totalStayRevenue) * 100)
          : 0,
    }))
    .sort((a, b) => b.revenue - a.revenue);

  // 4. Top productos / consumos extras
  const productMap = new Map<string, { quantity: number; revenue: number }>();
  let extrasRevenue = 0;
  for (const ex of extrasDb) {
    const amt = Number(ex.totalPrice);
    extrasRevenue = roundMoney(extrasRevenue + amt);
    const prev = productMap.get(ex.concept) ?? { quantity: 0, revenue: 0 };
    productMap.set(ex.concept, {
      quantity: prev.quantity + ex.quantity,
      revenue: roundMoney(prev.revenue + amt),
    });
  }

  const topProducts: TopProductItem[] = Array.from(productMap.entries())
    .map(([name, entry]) => ({
      name,
      quantity: entry.quantity,
      revenue: entry.revenue,
    }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8);

  // 5. Resumen de turnos de caja
  let totalShiftDifference = 0;
  const shifts: ShiftReportItem[] = shiftsDb.map((shift) => {
    const cashCollected = shift.payments
      .filter((p) => p.method === "CASH")
      .reduce((acc, p) => acc + Number(p.amount), 0);
    const totalCollected = roundMoney(
      shift.payments.reduce((acc, p) => acc + Number(p.amount), 0),
    );
    const initialCash = Number(shift.initialCash);
    const expectedCash =
      shift.expectedCash !== null
        ? Number(shift.expectedCash)
        : roundMoney(initialCash + cashCollected);
    const actualCash = shift.actualCash !== null ? Number(shift.actualCash) : null;
    const difference = shift.difference !== null ? Number(shift.difference) : null;

    if (difference !== null) {
      totalShiftDifference = roundMoney(totalShiftDifference + difference);
    }

    return {
      id: shift.id,
      userName: shift.user.name,
      userUsername: shift.user.username,
      status: shift.status,
      openedAt: shift.openedAt.toISOString(),
      closedAt: shift.closedAt ? shift.closedAt.toISOString() : null,
      initialCash,
      expectedCash,
      actualCash,
      difference,
      totalCollected,
      paymentsCount: shift.payments.length,
    };
  });

  const webBookingsCount = bookingsDb.filter((b) => b.origin === "WEB").length;
  const cancelledBookingsCount = bookingsDb.filter(
    (b) => b.status === "CANCELLED" || b.status === "NO_SHOW",
  ).length;
  const currentOccupancyRate =
    totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  const data: ReportsData = {
    fromDate: fromStr,
    toDate: toStr,
    preset,
    kpis: {
      totalRevenue,
      paymentsCount,
      averageTicket,
      staysCount: staysDb.length,
      bookingsCount: bookingsDb.length,
      webBookingsCount,
      cancelledBookingsCount,
      extrasRevenue,
      currentOccupancyRate,
      occupiedRooms,
      totalRooms,
      totalShiftDifference,
    },
    byPaymentMethod,
    byReceiptType,
    byRoomType,
    topProducts,
    dailyRevenue,
    shifts,
  };

  return <ReportsDashboard data={data} />;
}
