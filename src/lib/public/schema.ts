import { z } from "zod";

export const publicAvailabilitySchema = z.object({
  checkInDate: z.string().min(10, "Selecciona fecha de llegada."),
  checkOutDate: z.string().min(10, "Selecciona fecha de salida."),
  guests: z.coerce.number().int().min(1).max(10).default(1),
});

export const publicBookingSchema = z.object({
  roomTypeId: z.coerce.number().int().positive("Selecciona un tipo de habitación."),
  checkInDate: z.string().min(10, "Fecha de llegada requerida."),
  checkOutDate: z.string().min(10, "Fecha de salida requerida."),
  numberOfGuests: z.coerce.number().int().min(1, "Mínimo 1 huésped.").max(10),
  documentType: z.enum(["DNI", "PASSPORT", "FOREIGNER_CARD", "RUC", "OTHER"]),
  documentNumber: z
    .string()
    .trim()
    .min(6, "Ingresa un número de documento válido.")
    .max(20, "Documento demasiado largo."),
  firstName: z
    .string()
    .trim()
    .min(2, "Ingresa tu nombre.")
    .max(80, "Nombre demasiado largo."),
  lastName: z
    .string()
    .trim()
    .min(2, "Ingresa tus apellidos.")
    .max(80, "Apellidos demasiado largos."),
  phone: z
    .string()
    .trim()
    .min(7, "Ingresa un teléfono o WhatsApp de contacto.")
    .max(25, "Teléfono inválido."),
  email: z
    .string()
    .trim()
    .email("Ingresa un correo electrónico válido.")
    .optional()
    .or(z.literal("")),
  clientNotes: z
    .string()
    .trim()
    .max(300, "Máximo 300 caracteres.")
    .optional()
    .or(z.literal("")),
});

export type PublicAvailabilityInput = z.infer<typeof publicAvailabilitySchema>;
export type PublicBookingInput = z.infer<typeof publicBookingSchema>;
