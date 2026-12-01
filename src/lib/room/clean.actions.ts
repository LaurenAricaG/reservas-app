"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/utils/permissions.utils";

export interface CleanRoomResult {
  success: boolean;
  message?: string;
}

/**
 * Marca una habitación en estado CLEANING como AVAILABLE (limpia y lista para alquiler).
 * Requiere permiso `rooms:clean` o `rooms:edit`.
 */
export async function markRoomCleanAction(
  roomId: number,
): Promise<CleanRoomResult> {
  try {
    const session = await auth();
    const permissions = session?.user?.permissions ?? [];

    if (
      !hasPermission(
        permissions,
        ["rooms:clean", "rooms:edit"],
        session?.user?.role,
      )
    ) {
      return {
        success: false,
        message: "No tienes permiso para marcar habitaciones como limpias.",
      };
    }

    const room = await prisma.room.findUnique({
      where: { id: roomId },
      include: {
        floor: { select: { name: true } },
        roomType: { select: { name: true } },
      },
    });

    if (!room || room.deletedAt !== null) {
      return {
        success: false,
        message: "No se encontró la habitación especificada.",
      };
    }

    if (room.status !== "CLEANING") {
      return {
        success: false,
        message: `La habitación ${room.number} no se encuentra en estado En limpieza.`,
      };
    }

    await prisma.room.update({
      where: { id: room.id },
      data: { status: "AVAILABLE" },
    });

    await createAuditLog({
      action: "ROOM_CLEANED",
      entity: "Room",
      entityId: room.id,
      details: {
        mensaje: `Habitación ${room.number} (${room.roomType.name} · ${room.floor.name}) marcada como limpia y disponible`,
        habitacionId: room.id,
        numeroHabitacion: room.number,
        piso: room.floor.name,
        tipoHabitacion: room.roomType.name,
        antes: { estado: "CLEANING" },
        despues: { estado: "AVAILABLE" },
      },
    });

    revalidatePath("/admin");
    revalidatePath("/admin/habitaciones");

    return {
      success: true,
      message: `Habitación ${room.number} marcada como limpia y disponible.`,
    };
  } catch (error) {
    console.error("Error al marcar habitación como limpia:", error);
    return {
      success: false,
      message: "Ocurrió un error al actualizar el estado de la habitación.",
    };
  }
}
