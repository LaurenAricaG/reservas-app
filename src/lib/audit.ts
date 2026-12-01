import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export interface CreateAuditLogParams {
  action: string;
  entity: string;
  entityId?: number | null;
  details: Record<string, any>;
  userId?: number | null;
}

const KEY_TRANSLATIONS: Record<string, string> = {
  name: "nombre",
  username: "usuario",
  email: "correo",
  phone: "telefono",
  address: "direccion",
  description: "descripcion",
  checkInTime: "horaCheckIn",
  checkOutTime: "horaCheckOut",
  logoUrl: "urlLogo",
  CASH: "efectivo",
  CARD: "tarjeta",
  TRANSFER: "transferencia",
  YAPE: "yape",
  PLIN: "plin",
};

const VALUE_TRANSLATIONS: Record<string, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  CHECKED_IN: "En estadía",
  CANCELLED: "Cancelada",
  NO_SHOW: "No se presentó",
  ACTIVE: "Activa",
  COMPLETED: "Finalizada",
  AVAILABLE: "Disponible",
  OCCUPIED: "Ocupada",
  RESERVED: "Reservada",
  CLEANING: "En limpieza",
  MAINTENANCE: "Fuera de servicio",
  OPEN: "Abierto",
  CLOSED: "Cerrado",
  CASH: "Efectivo",
  CARD: "Tarjeta",
  TRANSFER: "Transferencia",
  YAPE: "Yape",
  PLIN: "Plin",
  TICKET: "Ticket",
  BOLETA: "Boleta de Venta",
  FACTURA: "Factura",
  RECEPTION: "Recepción",
  WEB: "Web Pública",
  FOREIGNER_CARD: "Carnet de Extranjería",
  PASSPORT: "Pasaporte",
  OTHER: "Otro",
};

function translateAuditValue(value: unknown): unknown {
  if (typeof value === "string") {
    return VALUE_TRANSLATIONS[value] ?? value;
  }
  if (Array.isArray(value)) {
    return value.map(translateAuditValue);
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const translatedKey = KEY_TRANSLATIONS[k] ?? k;
      out[translatedKey] = translateAuditValue(v);
    }
    return out;
  }
  return value;
}

/**
 * Registra una actividad en la bitácora del sistema (AuditLog).
 * Garantiza que cada ID cuente con su descripción y contexto entendible
 * para un monitoreo claro de las acciones realizadas.
 */
export async function createAuditLog({
  action,
  entity,
  entityId,
  details,
  userId,
}: CreateAuditLogParams) {
  try {
    let resolvedUserId = userId ?? null;
    let resolvedUserData: {
      usuarioId: number | null;
      nombre: string;
      usuario: string;
      rol: string;
    } | null = null;

    const session = await auth();
    if (session?.user) {
      const sessionUserId = session.user.id ? Number(session.user.id) : null;
      if (!resolvedUserId || resolvedUserId === sessionUserId) {
        resolvedUserId = sessionUserId;
        if (session.user.name && session.user.username && session.user.role) {
          resolvedUserData = {
            usuarioId: resolvedUserId,
            nombre: session.user.name,
            usuario: session.user.username,
            rol: session.user.role,
          };
        }
      }
    }

    // Si aún faltan datos del responsable (ej. se pasó un userId explícito o faltó algún campo), consultar BD
    if (!resolvedUserData && resolvedUserId) {
      const dbUser = await prisma.user.findUnique({
        where: { id: resolvedUserId },
        select: {
          id: true,
          name: true,
          username: true,
          role: { select: { name: true } },
        },
      });

      if (dbUser) {
        resolvedUserData = {
          usuarioId: dbUser.id,
          nombre: dbUser.name,
          usuario: dbUser.username,
          rol: dbUser.role.name,
        };
      }
    }

    const finalResponsible = details.usuarioResponsable ||
      resolvedUserData || {
        usuarioId: resolvedUserId,
        nombre: "Sistema",
        usuario: "sistema",
        rol: "SISTEMA",
      };

    const enrichedDetails = translateAuditValue({
      ...details,
      usuarioResponsable: finalResponsible,
      fechaRegistro: new Date().toISOString(),
    }) as Record<string, any>;

    return await prisma.auditLog.create({
      data: {
        action,
        entity,
        entityId: entityId ?? null,
        userId: resolvedUserId,
        details: enrichedDetails,
      },
    });
  } catch (error) {
    console.error("Error al registrar en AuditLog:", error);
    return null;
  }
}
