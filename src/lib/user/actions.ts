"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/utils/permissions.utils";
import {
  createUserSchema,
  updateUserSchema,
  createRoleSchema,
  updateRoleSchema,
  type CreateUserInput,
  type UpdateUserInput,
  type CreateRoleInput,
  type UpdateRoleInput,
} from "./schema";

export interface UserActionResult<T = unknown> {
  success: boolean;
  message?: string;
  errors?: Record<string, string>;
  data?: T;
}

const MANAGE_PERMS = ["users:manage", "users:create", "users:update", "users:delete"];
const MANAGE_ROLE_PERMS = ["roles:manage", "roles:create", "roles:update", "roles:delete", "users:manage"];

/**
 * Crea un nuevo usuario con contraseña encriptada (bcryptjs) y auditoría.
 */
export async function createUserAction(
  input: CreateUserInput,
): Promise<UserActionResult> {
  try {
    const session = await auth();
    const permissions = session?.user?.permissions ?? [];

    if (!hasPermission(permissions, MANAGE_PERMS, session?.user?.role)) {
      return {
        success: false,
        message: "No tienes permiso para crear usuarios.",
      };
    }

    const parsed = createUserSchema.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        if (field && !errors[field]) errors[field] = issue.message;
      });
      return { success: false, errors };
    }

    const data = parsed.data;

    const [existingUsername, existingEmail, role] = await Promise.all([
      prisma.user.findUnique({ where: { username: data.username } }),
      prisma.user.findUnique({ where: { email: data.email } }),
      prisma.role.findFirst({
        where: { id: data.roleId, deletedAt: null, isActive: true },
      }),
    ]);

    if (existingUsername) {
      return {
        success: false,
        errors: {
          username: `El nombre de usuario "@${data.username}" ya está en uso.`,
        },
      };
    }

    if (existingEmail) {
      return {
        success: false,
        errors: {
          email: `El correo "${data.email}" ya está registrado.`,
        },
      };
    }

    if (!role) {
      return {
        success: false,
        errors: { roleId: "El rol seleccionado no existe o está inactivo." },
      };
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.password, salt);

    const user = await prisma.user.create({
      data: {
        name: data.name,
        username: data.username,
        email: data.email,
        passwordHash,
        roleId: role.id,
        isActive: true,
      },
    });

    await createAuditLog({
      action: "USER_CREATED",
      entity: "User",
      entityId: user.id,
      details: {
        mensaje: `Se creó el usuario "${user.name}" (@${user.username}) con rol ${role.name}`,
        usuarioId: user.id,
        username: user.username,
        email: user.email,
        rol: role.name,
      },
    });

    revalidatePath("/admin/usuarios");
    revalidatePath("/admin/roles");

    return {
      success: true,
      message: `Usuario "${user.name}" (@${user.username}) creado correctamente.`,
      data: { id: user.id },
    };
  } catch (error) {
    console.error("Error al crear usuario:", error);
    return {
      success: false,
      message: "Ocurrió un error inesperado al crear el usuario.",
    };
  }
}

/**
 * Actualiza los datos de un usuario existente (y opcionalmente su contraseña).
 */
export async function updateUserAction(
  input: UpdateUserInput,
): Promise<UserActionResult> {
  try {
    const session = await auth();
    const permissions = session?.user?.permissions ?? [];

    if (!hasPermission(permissions, MANAGE_PERMS, session?.user?.role)) {
      return {
        success: false,
        message: "No tienes permiso para editar usuarios.",
      };
    }

    const parsed = updateUserSchema.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        if (field && !errors[field]) errors[field] = issue.message;
      });
      return { success: false, errors };
    }

    const data = parsed.data;
    const currentUserId = session?.user?.id ? Number(session.user.id) : null;

    const existing = await prisma.user.findUnique({
      where: { id: data.id },
      include: { role: true },
    });

    if (!existing) {
      return { success: false, message: "No se encontró el usuario." };
    }

    const [dupUsername, dupEmail, targetRole] = await Promise.all([
      prisma.user.findFirst({
        where: { username: data.username, id: { not: data.id } },
      }),
      prisma.user.findFirst({
        where: { email: data.email, id: { not: data.id } },
      }),
      prisma.role.findFirst({
        where: { id: data.roleId, deletedAt: null },
      }),
    ]);

    if (dupUsername) {
      return {
        success: false,
        errors: {
          username: `El usuario "@${data.username}" ya pertenece a otra cuenta.`,
        },
      };
    }

    if (dupEmail) {
      return {
        success: false,
        errors: {
          email: `El correo "${data.email}" ya pertenece a otra cuenta.`,
        },
      };
    }

    if (!targetRole) {
      return {
        success: false,
        errors: { roleId: "El rol seleccionado no existe." },
      };
    }

    if (
      currentUserId === existing.id &&
      existing.role.name === "ADMIN" &&
      targetRole.name !== "ADMIN"
    ) {
      return {
        success: false,
        errors: {
          roleId: "No puedes quitarte el rol ADMIN a tu propia cuenta.",
        },
      };
    }

    let passwordHash: string | undefined;
    if (data.password) {
      const salt = await bcrypt.genSalt(10);
      passwordHash = await bcrypt.hash(data.password, salt);
    }

    await prisma.user.update({
      where: { id: existing.id },
      data: {
        name: data.name,
        username: data.username,
        email: data.email,
        roleId: targetRole.id,
        ...(passwordHash ? { passwordHash } : {}),
      },
    });

    await createAuditLog({
      action: "USER_UPDATED",
      entity: "User",
      entityId: existing.id,
      details: {
        mensaje: `Se actualizó el usuario "${data.name}" (@${data.username}) — Rol: ${targetRole.name}${passwordHash ? " (contraseña actualizada)" : ""}`,
        antes: {
          name: existing.name,
          username: existing.username,
          email: existing.email,
          rol: existing.role.name,
        },
        despues: {
          name: data.name,
          username: data.username,
          email: data.email,
          rol: targetRole.name,
          cambioContrasena: Boolean(passwordHash),
        },
      },
    });

    revalidatePath("/admin/usuarios");
    revalidatePath("/admin/roles");

    return {
      success: true,
      message: `Usuario "${data.name}" actualizado correctamente.`,
    };
  } catch (error) {
    console.error("Error al actualizar usuario:", error);
    return {
      success: false,
      message: "Ocurrió un error inesperado al actualizar el usuario.",
    };
  }
}

/**
 * Activa o desactiva un usuario (soft-delete + isActive).
 */
export async function toggleUserStatusAction(
  id: number,
  activate: boolean,
): Promise<UserActionResult> {
  try {
    const session = await auth();
    const permissions = session?.user?.permissions ?? [];

    if (!hasPermission(permissions, MANAGE_PERMS, session?.user?.role)) {
      return {
        success: false,
        message: "No tienes permiso para cambiar el estado de usuarios.",
      };
    }

    const currentUserId = session?.user?.id ? Number(session.user.id) : null;
    if (!activate && currentUserId === id) {
      return {
        success: false,
        message: "No puedes desactivar tu propia cuenta mientras estás conectado.",
      };
    }

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, message: "No se encontró el usuario." };
    }

    await prisma.user.update({
      where: { id },
      data: {
        isActive: activate,
        deletedAt: activate ? null : new Date(),
      },
    });

    await createAuditLog({
      action: activate ? "USER_RESTORED" : "USER_DEACTIVATED",
      entity: "User",
      entityId: id,
      details: {
        mensaje: activate
          ? `Se habilitó el usuario "${existing.name}" (@${existing.username})`
          : `Se desactivó el usuario "${existing.name}" (@${existing.username})`,
        usuarioId: id,
        username: existing.username,
      },
    });

    revalidatePath("/admin/usuarios");
    revalidatePath("/admin/roles");

    return {
      success: true,
      message: activate
        ? `Usuario "${existing.name}" habilitado correctamente.`
        : `Usuario "${existing.name}" desactivado correctamente.`,
    };
  } catch (error) {
    console.error("Error al cambiar estado de usuario:", error);
    return {
      success: false,
      message: "Ocurrió un error inesperado al actualizar el estado del usuario.",
    };
  }
}

/**
 * Crea un nuevo rol y asigna sus permisos.
 */
export async function createRoleAction(
  input: CreateRoleInput,
): Promise<UserActionResult> {
  try {
    const session = await auth();
    const permissions = session?.user?.permissions ?? [];

    if (!hasPermission(permissions, MANAGE_ROLE_PERMS, session?.user?.role)) {
      return {
        success: false,
        message: "No tienes permiso para crear roles.",
      };
    }

    const parsed = createRoleSchema.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        if (field && !errors[field]) errors[field] = issue.message;
      });
      return { success: false, errors };
    }

    const data = parsed.data;
    const duplicate = await prisma.role.findFirst({
      where: { name: { equals: data.name, mode: "insensitive" } },
    });

    if (duplicate) {
      return {
        success: false,
        errors: { name: `Ya existe un rol con el nombre "${data.name}".` },
      };
    }

    const uniquePermIds = Array.from(new Set(data.permissionIds));

    const role = await prisma.$transaction(async (tx) => {
      const created = await tx.role.create({
        data: {
          name: data.name,
          description: data.description,
          isActive: true,
        },
      });

      if (uniquePermIds.length > 0) {
        await tx.rolePermission.createMany({
          data: uniquePermIds.map((permissionId) => ({
            roleId: created.id,
            permissionId,
          })),
        });
      }

      return created;
    });

    await createAuditLog({
      action: "ROLE_CREATED",
      entity: "Role",
      entityId: role.id,
      details: {
        mensaje: `Se creó el rol "${role.name}" con ${uniquePermIds.length} permisos`,
        rolId: role.id,
        nombre: role.name,
        totalPermisos: uniquePermIds.length,
      },
    });

    revalidatePath("/admin/usuarios");
    revalidatePath("/admin/roles");

    return {
      success: true,
      message: `Rol "${role.name}" creado correctamente.`,
      data: { id: role.id },
    };
  } catch (error) {
    console.error("Error al crear rol:", error);
    return {
      success: false,
      message: "Ocurrió un error inesperado al crear el rol.",
    };
  }
}

/**
 * Actualiza un rol existente y sincroniza su matriz de permisos.
 */
export async function updateRoleAction(
  input: UpdateRoleInput,
): Promise<UserActionResult> {
  try {
    const session = await auth();
    const permissions = session?.user?.permissions ?? [];

    if (!hasPermission(permissions, MANAGE_ROLE_PERMS, session?.user?.role)) {
      return {
        success: false,
        message: "No tienes permiso para editar roles y permisos.",
      };
    }

    const parsed = updateRoleSchema.safeParse(input);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        if (field && !errors[field]) errors[field] = issue.message;
      });
      return { success: false, errors };
    }

    const data = parsed.data;
    const existing = await prisma.role.findUnique({
      where: { id: data.id },
      include: { permissions: { select: { permissionId: true } } },
    });
    if (!existing) {
      return { success: false, message: "No se encontró el rol." };
    }

    if (existing.name === "ADMIN" && data.name !== "ADMIN") {
      return {
        success: false,
        errors: { name: "El nombre del rol principal ADMIN no puede cambiarse." },
      };
    }

    const duplicate = await prisma.role.findFirst({
      where: {
        id: { not: data.id },
        name: { equals: data.name, mode: "insensitive" },
      },
    });

    if (duplicate) {
      return {
        success: false,
        errors: { name: `Ya existe otro rol llamado "${data.name}".` },
      };
    }

    const uniquePermIds = Array.from(new Set(data.permissionIds));

    await prisma.$transaction(async (tx) => {
      await tx.role.update({
        where: { id: existing.id },
        data: {
          name: data.name,
          description: data.description,
        },
      });

      await tx.rolePermission.deleteMany({
        where: { roleId: existing.id },
      });

      if (uniquePermIds.length > 0) {
        await tx.rolePermission.createMany({
          data: uniquePermIds.map((permissionId) => ({
            roleId: existing.id,
            permissionId,
          })),
        });
      }
    });

    await createAuditLog({
      action: "ROLE_UPDATED",
      entity: "Role",
      entityId: existing.id,
      details: {
        mensaje: `Se actualizó el rol "${data.name}" con ${uniquePermIds.length} permisos asignados`,
        antes: {
          name: existing.name,
          description: existing.description,
          totalPermisos: existing.permissions.length,
        },
        despues: {
          name: data.name,
          description: data.description,
          totalPermisos: uniquePermIds.length,
        },
      },
    });

    revalidatePath("/admin/usuarios");
    revalidatePath("/admin/roles");

    return {
      success: true,
      message: `Rol "${data.name}" y sus permisos actualizados correctamente.`,
    };
  } catch (error) {
    console.error("Error al actualizar rol:", error);
    return {
      success: false,
      message: "Ocurrió un error inesperado al actualizar el rol.",
    };
  }
}

/**
 * Activa o desactiva un rol (bloqueando o habilitando el acceso a sus usuarios).
 */
export async function toggleRoleStatusAction(
  id: number,
  activate: boolean,
): Promise<UserActionResult> {
  try {
    const session = await auth();
    const permissions = session?.user?.permissions ?? [];

    if (!hasPermission(permissions, MANAGE_ROLE_PERMS, session?.user?.role)) {
      return {
        success: false,
        message: "No tienes permiso para cambiar el estado de roles.",
      };
    }

    const existing = await prisma.role.findUnique({ where: { id } });
    if (!existing) {
      return { success: false, message: "No se encontró el rol." };
    }

    if (!activate && existing.name === "ADMIN") {
      return {
        success: false,
        message: "El rol ADMIN no puede ser desactivado.",
      };
    }

    await prisma.role.update({
      where: { id },
      data: {
        isActive: activate,
        deletedAt: activate ? null : new Date(),
      },
    });

    await createAuditLog({
      action: activate ? "ROLE_RESTORED" : "ROLE_DEACTIVATED",
      entity: "Role",
      entityId: id,
      details: {
        mensaje: activate
          ? `Se habilitó el rol "${existing.name}"`
          : `Se desactivó el rol "${existing.name}"`,
        rolId: id,
        nombre: existing.name,
      },
    });

    revalidatePath("/admin/usuarios");
    revalidatePath("/admin/roles");

    return {
      success: true,
      message: activate
        ? `Rol "${existing.name}" habilitado correctamente.`
        : `Rol "${existing.name}" desactivado correctamente.`,
    };
  } catch (error) {
    console.error("Error al cambiar estado de rol:", error);
    return {
      success: false,
      message: "Ocurrió un error inesperado al actualizar el estado del rol.",
    };
  }
}
