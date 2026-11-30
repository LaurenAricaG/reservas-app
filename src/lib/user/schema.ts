import { z } from "zod";

const optionalText = (maxLen: number, label: string) =>
  z
    .string()
    .trim()
    .max(maxLen, `${label} no puede exceder los ${maxLen} caracteres.`)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null));

export const createUserSchema = z.object({
  name: z
    .string({ message: "Ingresa el nombre completo." })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(100, "El nombre no puede exceder los 100 caracteres."),
  username: z
    .string({ message: "Ingresa un nombre de usuario." })
    .trim()
    .toLowerCase()
    .min(3, "El usuario debe tener al menos 3 caracteres.")
    .max(40, "El usuario no puede exceder los 40 caracteres.")
    .regex(
      /^[a-z0-9._-]+$/,
      "Solo se permiten letras, números, puntos, guiones y guion bajo.",
    ),
  email: z
    .string({ message: "Ingresa un correo electrónico." })
    .trim()
    .toLowerCase()
    .email("Ingresa un correo electrónico válido.")
    .max(120, "El correo no puede exceder los 120 caracteres."),
  password: z
    .string({ message: "Ingresa una contraseña." })
    .min(6, "La contraseña debe tener al menos 6 caracteres.")
    .max(100, "La contraseña es demasiado larga."),
  roleId: z
    .number({ message: "Selecciona un rol." })
    .int("Rol inválido.")
    .positive("Selecciona un rol válido."),
});

export type CreateUserInput = z.input<typeof createUserSchema>;

export const updateUserSchema = z.object({
  id: z.number().int().positive("Usuario inválido."),
  name: z
    .string({ message: "Ingresa el nombre completo." })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(100, "El nombre no puede exceder los 100 caracteres."),
  username: z
    .string({ message: "Ingresa un nombre de usuario." })
    .trim()
    .toLowerCase()
    .min(3, "El usuario debe tener al menos 3 caracteres.")
    .max(40, "El usuario no puede exceder los 40 caracteres.")
    .regex(
      /^[a-z0-9._-]+$/,
      "Solo se permiten letras, números, puntos, guiones y guion bajo.",
    ),
  email: z
    .string({ message: "Ingresa un correo electrónico." })
    .trim()
    .toLowerCase()
    .email("Ingresa un correo electrónico válido.")
    .max(120, "El correo no puede exceder los 120 caracteres."),
  password: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null))
    .refine((val) => val === null || val.length >= 6, {
      message: "La nueva contraseña debe tener al menos 6 caracteres.",
    }),
  roleId: z
    .number({ message: "Selecciona un rol." })
    .int("Rol inválido.")
    .positive("Selecciona un rol válido."),
});

export type UpdateUserInput = z.input<typeof updateUserSchema>;

export const createRoleSchema = z.object({
  name: z
    .string({ message: "Ingresa el nombre del rol." })
    .trim()
    .toUpperCase()
    .min(2, "El nombre del rol debe tener al menos 2 caracteres.")
    .max(50, "El nombre del rol no puede exceder los 50 caracteres."),
  description: optionalText(250, "La descripción"),
  permissionIds: z.array(z.number().int().positive()).default([]),
});

export type CreateRoleInput = z.input<typeof createRoleSchema>;

export const updateRoleSchema = z.object({
  id: z.number().int().positive("Rol inválido."),
  name: z
    .string({ message: "Ingresa el nombre del rol." })
    .trim()
    .toUpperCase()
    .min(2, "El nombre del rol debe tener al menos 2 caracteres.")
    .max(50, "El nombre del rol no puede exceder los 50 caracteres."),
  description: optionalText(250, "La descripción"),
  permissionIds: z.array(z.number().int().positive()).default([]),
});

export type UpdateRoleInput = z.input<typeof updateRoleSchema>;
