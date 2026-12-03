"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { createAuditLog } from "@/lib/audit";
import {
  publicAvailabilitySchema,
  publicBookingSchema,
  type PublicAvailabilityInput,
  type PublicBookingInput,
} from "./schema";
import type {
  PublicAvailabilityMap,
  PublicBookingConfirmation,
} from "@/types/public";

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseHotelDates(checkInStr: string, checkOutStr: string) {
  const checkInDate = new Date(`${checkInStr.slice(0, 10)}T14:00:00`);
  const checkOutDate = new Date(`${checkOutStr.slice(0, 10)}T12:00:00`);
  return { checkInDate, checkOutDate };
}

function calcNights(checkInStr: string, checkOutStr: string): number {
  const start = new Date(`${checkInStr.slice(0, 10)}T00:00:00`);
  const end = new Date(`${checkOutStr.slice(0, 10)}T00:00:00`);
  const diffDays = Math.round(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
  );
  return Math.max(1, diffDays);
}

async function generateNextBookingCode(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `RES-${year}-`;
  const lastBooking = await prisma.booking.findFirst({
    where: { code: { startsWith: prefix } },
    orderBy: { id: "desc" },
    select: { code: true },
  });

  let nextNumber = 1;
  if (lastBooking?.code) {
    const numericPart = Number(lastBooking.code.replace(prefix, ""));
    if (!Number.isNaN(numericPart) && numericPart > 0) {
      nextNumber = numericPart + 1;
    }
  }
  return `${prefix}${String(nextNumber).padStart(4, "0")}`;
}

/**
 * Consulta disponibilidad real por tipo de habitación para un rango de fechas.
 */
export async function checkPublicAvailabilityAction(
  input: PublicAvailabilityInput,
): Promise<{
  success: boolean;
  message?: string;
  availability?: PublicAvailabilityMap;
}> {
  try {
    const parsed = publicAvailabilitySchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        message: "Selecciona un rango de fechas válido.",
      };
    }

    const { checkInDate, checkOutDate } = parseHotelDates(
      parsed.data.checkInDate,
      parsed.data.checkOutDate,
    );

    if (
      Number.isNaN(checkInDate.getTime()) ||
      Number.isNaN(checkOutDate.getTime()) ||
      checkOutDate <= checkInDate
    ) {
      return {
        success: false,
        message: "La fecha de salida debe ser posterior a la fecha de llegada.",
      };
    }

    const [rooms, conflictingBookings, conflictingStays] = await Promise.all([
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

    const busyRoomIds = new Set<number>([
      ...conflictingBookings.map((b) => b.roomId),
      ...conflictingStays.map((s) => s.roomId),
    ]);

    const availability: PublicAvailabilityMap = {};

    for (const room of rooms) {
      if (!availability[room.roomTypeId]) {
        availability[room.roomTypeId] = {
          availableCount: 0,
          firstAvailableRoomId: null,
        };
      }
      if (!busyRoomIds.has(room.id)) {
        availability[room.roomTypeId].availableCount++;
        if (availability[room.roomTypeId].firstAvailableRoomId === null) {
          availability[room.roomTypeId].firstAvailableRoomId = room.id;
        }
      }
    }

    return { success: true, availability };
  } catch (error) {
    console.error("Error al consultar disponibilidad pública:", error);
    return {
      success: false,
      message: "No se pudo consultar la disponibilidad en este momento.",
    };
  }
}

/**
 * Crea una reserva web pública (origin: WEB, status: PENDING) asignando
 * automáticamente la primera habitación disponible del tipo seleccionado.
 */
export async function createPublicBookingAction(
  input: PublicBookingInput,
): Promise<{
  success: boolean;
  message?: string;
  errors?: Record<string, string>;
  data?: PublicBookingConfirmation;
}> {
  try {
    const parsed = publicBookingSchema.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        if (field && !errors[field]) errors[field] = issue.message;
      });
      return { success: false, errors };
    }

    const data = parsed.data;
    const { checkInDate, checkOutDate } = parseHotelDates(
      data.checkInDate,
      data.checkOutDate,
    );

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    if (
      Number.isNaN(checkInDate.getTime()) ||
      Number.isNaN(checkOutDate.getTime()) ||
      checkOutDate <= checkInDate
    ) {
      return {
        success: false,
        errors: {
          checkOutDate: "La salida debe ser posterior a la fecha de llegada.",
        },
      };
    }

    if (checkInDate < todayStart) {
      return {
        success: false,
        errors: {
          checkInDate: "La fecha de llegada no puede ser anterior a hoy.",
        },
      };
    }

    const roomType = await prisma.roomType.findFirst({
      where: { id: data.roomTypeId, isActive: true, deletedAt: null },
    });

    if (!roomType) {
      return {
        success: false,
        message: "El tipo de habitación seleccionado no está disponible.",
      };
    }

    if (data.numberOfGuests > roomType.maxGuests) {
      return {
        success: false,
        errors: {
          numberOfGuests: `Esta categoría admite máximo ${roomType.maxGuests} huésped(es).`,
        },
      };
    }

    // Buscar habitación libre de ese tipo para el rango solicitado
    const candidateRooms = await prisma.room.findMany({
      where: {
        roomTypeId: roomType.id,
        deletedAt: null,
        status: { not: "MAINTENANCE" },
      },
      orderBy: { number: "asc" },
      select: { id: true, number: true },
    });

    if (candidateRooms.length === 0) {
      return {
        success: false,
        message: "No hay habitaciones operativas para esta categoría.",
      };
    }

    const candidateIds = candidateRooms.map((r) => r.id);

    const [conflictingBookings, conflictingStays] = await Promise.all([
      prisma.booking.findMany({
        where: {
          roomId: { in: candidateIds },
          status: { in: ["PENDING", "CONFIRMED", "CHECKED_IN"] },
          checkInDate: { lt: checkOutDate },
          checkOutDate: { gt: checkInDate },
        },
        select: { roomId: true },
      }),
      prisma.stay.findMany({
        where: {
          roomId: { in: candidateIds },
          status: "ACTIVE",
          checkInAt: { lt: checkOutDate },
          expectedCheckOut: { gt: checkInDate },
        },
        select: { roomId: true },
      }),
    ]);

    const busyIds = new Set<number>([
      ...conflictingBookings.map((b) => b.roomId),
      ...conflictingStays.map((s) => s.roomId),
    ]);

    const assignedRoom = candidateRooms.find((r) => !busyIds.has(r.id));

    if (!assignedRoom) {
      return {
        success: false,
        message:
          "Lo sentimos, ya no quedan habitaciones libres en esta categoría para las fechas elegidas.",
      };
    }

    const nights = calcNights(data.checkInDate, data.checkOutDate);
    const totalPrice = roundMoney(Number(roomType.basePrice) * nights);
    const code = await generateNextBookingCode();

    // Buscar o crear huésped por documento
    let guest = await prisma.guest.findUnique({
      where: { documentNumber: data.documentNumber },
    });

    if (guest) {
      guest = await prisma.guest.update({
        where: { id: guest.id },
        data: {
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          email: data.email || guest.email,
          deletedAt: null,
        },
      });
    } else {
      guest = await prisma.guest.create({
        data: {
          documentType: data.documentType,
          documentNumber: data.documentNumber,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          email: data.email || null,
          nationality: "Peruana",
        },
      });
    }

    const booking = await prisma.booking.create({
      data: {
        code,
        origin: "WEB",
        roomId: assignedRoom.id,
        guestId: guest.id,
        checkInDate,
        checkOutDate,
        numberOfGuests: data.numberOfGuests,
        status: "PENDING",
        totalPrice,
        depositPaid: 0,
        clientNotes: data.clientNotes || null,
      },
    });

    await createAuditLog({
      action: "BOOKING_CREATED",
      entity: "Booking",
      entityId: booking.id,
      details: {
        mensaje: `Nueva reserva web ${booking.code} para Hab. ${assignedRoom.number} (${roomType.name}) por ${guest.firstName} ${guest.lastName}`,
        codigo: booking.code,
        origen: "WEB",
        habitacion: assignedRoom.number,
        tipoHabitacion: roomType.name,
        huesped: `${guest.firstName} ${guest.lastName}`,
        documento: `${guest.documentType}: ${guest.documentNumber}`,
        noches: nights,
        total: totalPrice,
        estado: "PENDING",
      },
    });

    revalidatePath("/admin/reservas");
    revalidatePath("/admin");

    return {
      success: true,
      message: `Reserva ${booking.code} registrada correctamente.`,
      data: {
        code: booking.code,
        roomTypeName: roomType.name,
        roomNumber: assignedRoom.number,
        checkInDate: data.checkInDate,
        checkOutDate: data.checkOutDate,
        nights,
        totalPrice,
        guestFullName: `${guest.firstName} ${guest.lastName}`,
      },
    };
  } catch (error) {
    console.error("Error al crear reserva web:", error);
    return {
      success: false,
      message: "Ocurrió un error al procesar tu reserva. Intenta nuevamente.",
    };
  }
}
