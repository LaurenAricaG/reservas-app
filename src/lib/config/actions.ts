"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/utils/permissions.utils";
import { hotelConfigSchema, type HotelConfigInput } from "./schema";

export interface ConfigActionResult {
  success: boolean;
  message?: string;
  errors?: Record<string, string>;
}

/**
 * Actualiza los parámetros generales del hotel (HotelConfig Singleton ID #1).
 */
export async function updateHotelConfigAction(
  input: HotelConfigInput,
): Promise<ConfigActionResult> {
  try {
    const session = await auth();
    const permissions = session?.user?.permissions ?? [];

    if (
      !hasPermission(
        permissions,
        ["config:update", "config:manage", "users:manage"],
        session?.user?.role,
      )
    ) {
      return {
        success: false,
        message: "No tienes permiso para modificar la configuración del hotel.",
      };
    }

    const parsed = hotelConfigSchema.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        if (field && !errors[field]) errors[field] = issue.message;
      });
      return { success: false, errors };
    }

    const data = parsed.data;

    const previous = await prisma.hotelConfig.findUnique({ where: { id: 1 } });

    await prisma.hotelConfig.upsert({
      where: { id: 1 },
      update: {
        name: data.name,
        description: data.description,
        ruc: data.ruc,
        address: data.address,
        phone: data.phone,
        whatsapp: data.whatsapp,
        email: data.email,
        checkInTime: data.checkInTime,
        checkOutTime: data.checkOutTime,
        logoUrl: data.logoUrl,
      },
      create: {
        id: 1,
        name: data.name,
        description: data.description,
        ruc: data.ruc,
        address: data.address,
        phone: data.phone,
        whatsapp: data.whatsapp,
        email: data.email,
        checkInTime: data.checkInTime,
        checkOutTime: data.checkOutTime,
        logoUrl: data.logoUrl,
      },
    });

    await createAuditLog({
      action: "HOTEL_CONFIG_UPDATED",
      entity: "HotelConfig",
      entityId: 1,
      details: {
        mensaje: `Se actualizó la configuración general de "${data.name}" (Check-In ${data.checkInTime} / Check-Out ${data.checkOutTime})`,
        antes: previous
          ? {
              name: previous.name,
              ruc: previous.ruc,
              address: previous.address,
              phone: previous.phone,
              whatsapp: previous.whatsapp,
              email: previous.email,
              checkInTime: previous.checkInTime,
              checkOutTime: previous.checkOutTime,
              logoUrl: previous.logoUrl,
            }
          : null,
        despues: {
          name: data.name,
          ruc: data.ruc,
          address: data.address,
          phone: data.phone,
          whatsapp: data.whatsapp,
          email: data.email,
          checkInTime: data.checkInTime,
          checkOutTime: data.checkOutTime,
          logoUrl: data.logoUrl,
        },
      },
    });

    revalidatePath("/admin/configuracion");
    revalidatePath("/admin");
    revalidatePath("/");

    return {
      success: true,
      message: "Configuración del hotel guardada correctamente.",
    };
  } catch (error) {
    console.error("Error al actualizar configuración del hotel:", error);
    return {
      success: false,
      message: "Ocurrió un error inesperado al guardar la configuración.",
    };
  }
}
