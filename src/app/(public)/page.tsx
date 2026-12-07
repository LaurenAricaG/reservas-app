import { prisma } from "@/lib/prisma";
import PublicPortal from "@/components/public/PublicPortal";
import type {
  PublicAvailabilityMap,
  PublicHotelInfo,
  PublicRoomTypeItem,
} from "@/types/public";

export const dynamic = "force-dynamic";

function toInputDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default async function HomePage() {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const defaultCheckIn = toInputDate(today);
  const defaultCheckOut = toInputDate(tomorrow);

  const checkInDate = new Date(`${defaultCheckIn}T14:00:00`);
  const checkOutDate = new Date(`${defaultCheckOut}T12:00:00`);

  const [configDb, roomTypesDb, operationalRoomsDb, conflictingBookings, conflictingStays] =
    await Promise.all([
      prisma.hotelConfig.findFirst({ orderBy: { id: "asc" } }),
      prisma.roomType.findMany({
        where: { isActive: true, deletedAt: null },
        orderBy: { basePrice: "asc" },
      }),
      prisma.room.findMany({
        where: {
          deletedAt: null,
          status: { not: "MAINTENANCE" },
          roomType: { isActive: true, deletedAt: null },
        },
        select: { id: true, roomTypeId: true },
        orderBy: { number: "asc" },
      }),
      prisma.booking.findMany({
        where: {
          status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
          checkInDate: { lt: checkOutDate },
          checkOutDate: { gt: checkInDate },
        },
        select: { roomId: true },
      }),
      prisma.stay.findMany({
        where: {
          status: "ACTIVE",
          checkInAt: { lt: checkOutDate },
          expectedCheckOut: { gt: checkInDate },
        },
        select: { roomId: true },
      }),
    ]);

  const hotel: PublicHotelInfo = {
    name: configDb?.name || "Hotel Party",
    description:
      configDb?.description ||
      "Alojamiento confortable con atención personalizada y reserva directa.",
    address: configDb?.address ?? null,
    phone: configDb?.phone ?? null,
    whatsapp: configDb?.whatsapp ?? null,
    email: configDb?.email ?? null,
    checkInTime: configDb?.checkInTime || "14:00",
    checkOutTime: configDb?.checkOutTime || "12:00",
    ruc: configDb?.ruc ?? null,
    logoUrl: configDb?.logoUrl ?? null,
  };

  const busyRoomIds = new Set<number>([
    ...conflictingBookings.map((b) => b.roomId),
    ...conflictingStays.map((s) => s.roomId),
  ]);

  const totalByType = new Map<number, number>();
  const initialAvailability: PublicAvailabilityMap = {};

  for (const room of operationalRoomsDb) {
    totalByType.set(room.roomTypeId, (totalByType.get(room.roomTypeId) ?? 0) + 1);
    if (!initialAvailability[room.roomTypeId]) {
      initialAvailability[room.roomTypeId] = {
        availableCount: 0,
        firstAvailableRoomId: null,
      };
    }
    if (!busyRoomIds.has(room.id)) {
      initialAvailability[room.roomTypeId].availableCount++;
      if (initialAvailability[room.roomTypeId].firstAvailableRoomId === null) {
        initialAvailability[room.roomTypeId].firstAvailableRoomId = room.id;
      }
    }
  }

  const roomTypes: PublicRoomTypeItem[] = roomTypesDb.map((rt) => ({
    id: rt.id,
    name: rt.name,
    description: rt.description,
    basePrice: Number(rt.basePrice),
    hourlyPrice: rt.hourlyPrice ? Number(rt.hourlyPrice) : null,
    maxGuests: rt.maxGuests,
    amenities: rt.amenities,
    images: rt.images,
    totalOperationalRooms: totalByType.get(rt.id) ?? 0,
  }));

  return (
    <PublicPortal
      hotel={hotel}
      roomTypes={roomTypes}
      initialAvailability={initialAvailability}
      defaultCheckIn={defaultCheckIn}
      defaultCheckOut={defaultCheckOut}
    />
  );
}
