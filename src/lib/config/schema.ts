import { z } from "zod";

const optionalText = (maxLen: number, label: string) =>
  z
    .string()
    .trim()
    .max(maxLen, `${label} no puede exceder los ${maxLen} caracteres.`)
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null));

export const hotelConfigSchema = z.object({
  name: z
    .string({ message: "Ingresa el nombre del hotel." })
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres.")
    .max(120, "El nombre no puede exceder los 120 caracteres."),
  description: optionalText(500, "La descripción"),
  ruc: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null))
    .refine((val) => val === null || /^\d{11}$/.test(val), {
      message: "El RUC debe tener exactamente 11 dígitos numéricos.",
    }),
  address: optionalText(250, "La dirección"),
  phone: optionalText(30, "El teléfono"),
  whatsapp: optionalText(30, "El número de WhatsApp"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null))
    .refine(
      (val) => val === null || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      { message: "Ingresa un correo electrónico válido." },
    ),
  checkInTime: z
    .string({ message: "Indica la hora de Check-In." })
    .regex(/^\d{2}:\d{2}$/, "Formato de hora inválido (HH:MM)."),
  checkOutTime: z
    .string({ message: "Indica la hora de Check-Out." })
    .regex(/^\d{2}:\d{2}$/, "Formato de hora inválido (HH:MM)."),
  logoUrl: z
    .string()
    .trim()
    .optional()
    .nullable()
    .transform((val) => (val && val.length > 0 ? val : null))
    .refine(
      (val) =>
        val === null ||
        val.startsWith("http://") ||
        val.startsWith("https://") ||
        val.startsWith("/"),
      { message: "Ingresa una URL válida (https://...) o ruta relativa." },
    ),
});

export type HotelConfigInput = z.input<typeof hotelConfigSchema>;
