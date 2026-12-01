import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { hasPermission } from "@/utils/permissions.utils";
import RoomRack from "@/components/rack";
import type {
  RackCashSummary,
  SerializedRackFloor,
  SerializedRackRoom,
} from "@/types/rack";

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export default async function AdminDashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  const permissions = session.user.permissions ?? [];
  const userRole = session.user.role;

  const canViewRack = hasPermission(
    permissions,
    ["rooms:read", "rooms:clean"],
    userRole,
  );

  if (!canViewRack) {
    return (
      <div className="bg-bg-card border border-border-default rounded-2xl p-8 max-w-xl mx-auto mt-10 text-center space-y-2 shadow-xs">
        <h1 className="text-lg font-bold text-text-primary">
          Bienvenido, {session.user.name || session.user.username}
        </h1>
        <p className="text-sm text-text-secondary">
          Selecciona uno de los módulos habilitados para tu rol ({userRole}) en
          el menú lateral.
        </p>
      </div>
    );
  }

  const canViewCash = hasPermission(
    permissions,
    ["cash:read", "cash:open", "cash:close"],
    userRole,
  );

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const [floorsDb, roomsDb, openShiftDb, todayArrivalsCount] =
    await Promise.all([
      prisma.floor.findMany({
        where: { deletedAt: null },
        orderBy: { number: "asc" },
        select: { id: true, number: true, name: true },
      }),
      prisma.room.findMany({
        where: { deletedAt: null },
        include: {
          floor: { select: { id: true, number: true, name: true } },
          roomType: {
            select: {
              name: true,
              basePrice: true,
              hourlyPrice: true,
              maxGuests: true,
            },
          },
          stays: {
            where: { status: "ACTIVE" },
            take: 1,
            orderBy: { checkInAt: "desc" },
            include: {
              primaryGuest: {
                select: {
                  firstName: true,
                  lastName: true,
                  documentType: true,
                  documentNumber: true,
                },
              },
              extraCharges: {
                select: { id: true },
              },
            },
          },
          bookings: {
            where: { status: { in: ["PENDING", "CONFIRMED"] } },
            take: 1,
            orderBy: { checkInDate: "asc" },
            include: {
              guest: {
                select: {
                  firstName: true,
                  lastName: true,
                  documentType: true,
                  documentNumber: true,
                },
              },
            },
          },
        },
        orderBy: [{ floor: { number: "asc" } }, { number: "asc" }],
      }),
      canViewCash
        ? prisma.cashShift.findFirst({
            where: { status: "OPEN" },
            include: {
              user: { select: { name: true } },
              payments: { select: { amount: true, method: true } },
            },
          })
        : Promise.resolve(null),
      prisma.booking.count({
        where: {
          status: { in: ["PENDING", "CONFIRMED"] },
          checkInDate: { lte: endOfToday },
        },
      }),
    ]);

  const floors: SerializedRackFloor[] = floorsDb.map((f) => ({
    id: f.id,
    number: f.number,
    name: f.name,
  }));

  const initialRooms: SerializedRackRoom[] = roomsDb.map((room) => {
    const activeStayDb = room.stays[0] ?? null;
    const upcomingBookingDb = room.bookings[0] ?? null;

    let activeStay = null;
    if (activeStayDb) {
      const totalAmount = roundMoney(Number(activeStayDb.totalAmount));
      const totalPaid = roundMoney(Number(activeStayDb.paidAmount));
      const pendingBalance = roundMoney(Math.max(0, totalAmount - totalPaid));

      activeStay = {
        id: activeStayDb.id,
        code: activeStayDb.code,
        guestFullName: `${activeStayDb.primaryGuest.firstName} ${activeStayDb.primaryGuest.lastName}`,
        guestDocument: `${activeStayDb.primaryGuest.documentType}: ${activeStayDb.primaryGuest.documentNumber}`,
        checkInAt: activeStayDb.checkInAt.toISOString(),
        expectedCheckOut: activeStayDb.expectedCheckOut.toISOString(),
        totalAmount,
        totalPaid,
        pendingBalance,
        extraChargesCount: activeStayDb.extraCharges.length,
      };
    }

    let upcomingBooking = null;
    if (upcomingBookingDb) {
      upcomingBooking = {
        id: upcomingBookingDb.id,
        code: upcomingBookingDb.code,
        status: upcomingBookingDb.status,
        origin: upcomingBookingDb.origin,
        guestFullName: `${upcomingBookingDb.guest.firstName} ${upcomingBookingDb.guest.lastName}`,
        guestDocument: `${upcomingBookingDb.guest.documentType}: ${upcomingBookingDb.guest.documentNumber}`,
        checkInDate: upcomingBookingDb.checkInDate.toISOString(),
        checkOutDate: upcomingBookingDb.checkOutDate.toISOString(),
        totalPrice: Number(upcomingBookingDb.totalPrice),
        depositPaid: Number(upcomingBookingDb.depositPaid),
      };
    }

    return {
      id: room.id,
      number: room.number,
      status: room.status,
      notes: room.notes,
      floorId: room.floor.id,
      floorNumber: room.floor.number,
      floorName: room.floor.name,
      roomTypeName: room.roomType.name,
      basePrice: Number(room.roomType.basePrice),
      hourlyPrice: room.roomType.hourlyPrice
        ? Number(room.roomType.hourlyPrice)
        : null,
      maxGuests: room.roomType.maxGuests,
      activeStay,
      upcomingBooking,
    };
  });

  let cashSummary: RackCashSummary | null = null;
  if (canViewCash) {
    if (openShiftDb) {
      const cashCollected = openShiftDb.payments
        .filter((p) => p.method === "CASH")
        .reduce((acc, p) => acc + Number(p.amount), 0);
      const totalCollected = openShiftDb.payments.reduce(
        (acc, p) => acc + Number(p.amount),
        0,
      );
      cashSummary = {
        isOpen: true,
        shiftId: openShiftDb.id,
        openedByName: openShiftDb.user.name,
        expectedCash: roundMoney(Number(openShiftDb.initialCash) + cashCollected),
        totalCollected: roundMoney(totalCollected),
      };
    } else {
      cashSummary = {
        isOpen: false,
        shiftId: null,
        openedByName: null,
        expectedCash: 0,
        totalCollected: 0,
      };
    }
  }

  return (
    <RoomRack
      initialRooms={initialRooms}
      floors={floors}
      cashSummary={cashSummary}
      todayArrivalsCount={todayArrivalsCount}
      permissions={permissions}
      userRole={userRole}
    />
  );
}
