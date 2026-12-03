"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  FiCheck,
  FiAlertCircle,
  FiCalendar,
  FiMessageCircle,
  FiCheckCircle,
} from "react-icons/fi";
import {
  Modal,
  Button,
  Input,
  Label,
  Select,
  Textarea,
  type SelectOption,
} from "@/components/ui";
import { publicBookingSchema } from "@/lib/public/schema";
import { createPublicBookingAction } from "@/lib/public/actions";
import type {
  PublicBookingConfirmation,
  PublicDocumentType,
  PublicHotelInfo,
  PublicRoomTypeItem,
} from "@/types/public";

interface PublicBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomType: PublicRoomTypeItem | null;
  hotel: PublicHotelInfo;
  initialCheckIn: string;
  initialCheckOut: string;
  initialGuests: number;
  onBooked: () => void;
}

const DOC_OPTIONS: SelectOption[] = [
  { value: "DNI", label: "DNI" },
  { value: "PASSPORT", label: "Pasaporte" },
  { value: "FOREIGNER_CARD", label: "Carnet de Extranjería" },
  { value: "RUC", label: "RUC (Empresa)" },
  { value: "OTHER", label: "Otro" },
];

function calcNights(from: string, to: string): number {
  if (!from || !to) return 1;
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  const diff = Math.round(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
  );
  return Math.max(1, diff);
}

function formatDisplayDate(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

function buildWhatsAppUrl(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

export default function PublicBookingModal({
  isOpen,
  onClose,
  roomType,
  hotel,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
  onBooked,
}: PublicBookingModalProps) {
  const [checkInDate, setCheckInDate] = useState(initialCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(initialCheckOut);
  const [numberOfGuests, setNumberOfGuests] = useState("1");
  const [documentType, setDocumentType] = useState<PublicDocumentType>("DNI");
  const [documentNumber, setDocumentNumber] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [clientNotes, setClientNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmation, setConfirmation] =
    useState<PublicBookingConfirmation | null>(null);

  useEffect(() => {
    if (!isOpen || !roomType) return;
    setCheckInDate(initialCheckIn);
    setCheckOutDate(initialCheckOut);
    setNumberOfGuests(String(Math.min(initialGuests, roomType.maxGuests)));
    setDocumentType("DNI");
    setDocumentNumber("");
    setFirstName("");
    setLastName("");
    setPhone("");
    setEmail("");
    setClientNotes("");
    setErrors({});
    setServerError(null);
    setConfirmation(null);
  }, [isOpen, roomType, initialCheckIn, initialCheckOut, initialGuests]);

  const guestOptions: SelectOption[] = useMemo(() => {
    const max = roomType?.maxGuests ?? 2;
    return Array.from({ length: max }, (_, i) => ({
      value: String(i + 1),
      label: `${i + 1} ${i === 0 ? "huésped" : "huéspedes"}`,
    }));
  }, [roomType]);

  if (!roomType) return null;

  const nights = calcNights(checkInDate, checkOutDate);
  const totalPrice = roomType.basePrice * nights;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const payload = {
      roomTypeId: roomType.id,
      checkInDate,
      checkOutDate,
      numberOfGuests: Number(numberOfGuests) || 1,
      documentType,
      documentNumber,
      firstName,
      lastName,
      phone,
      email,
      clientNotes,
    };

    const parsed = publicBookingSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        if (field && !nextErrors[field]) nextErrors[field] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const res = await createPublicBookingAction(parsed.data);
      if (res.success && res.data) {
        setConfirmation(res.data);
        toast.success(`Reserva ${res.data.code} registrada.`);
        onBooked();
      } else {
        if (res.errors) setErrors(res.errors);
        if (res.message) setServerError(res.message);
      }
    } catch {
      setServerError("No se pudo procesar tu reserva. Intenta nuevamente.");
    } finally {
      setLoading(false);
    }
  };

  if (confirmation) {
    const waText = `Hola ${hotel.name}, acabo de registrar la reserva ${confirmation.code} (${confirmation.roomTypeName}, del ${formatDisplayDate(confirmation.checkInDate)} al ${formatDisplayDate(confirmation.checkOutDate)}) a nombre de ${confirmation.guestFullName}. Quisiera confirmar mi reserva.`;

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        size="md"
        title="Solicitud de reserva registrada"
        subtitle="Tu habitación ha quedado pre-reservada a la espera de confirmación."
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2.5 w-full">
            <Button variant="secondary" onClick={onClose}>
              Cerrar
            </Button>
            {hotel.whatsapp && (
              <a
                href={buildWhatsAppUrl(hotel.whatsapp, waText)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
              >
                <FiMessageCircle className="w-4 h-4" />
                <span>Confirmar por WhatsApp</span>
              </a>
            )}
          </div>
        }
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-start gap-3">
            <FiCheckCircle className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-text-primary text-sm">
                Código de reserva:{" "}
                <span className="font-mono text-emerald-800">
                  {confirmation.code}
                </span>
              </p>
              <p className="text-text-secondary">
                Guarda este código. Nuestro equipo de recepción confirmará tu
                reserva a la brevedad.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-bg-surface border border-border-default space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-text-secondary">Categoría</span>
              <span className="font-semibold text-text-primary">
                {confirmation.roomTypeName} (Hab. {confirmation.roomNumber})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Huésped</span>
              <span className="font-semibold text-text-primary">
                {confirmation.guestFullName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Estancia</span>
              <span className="font-medium text-text-primary">
                {formatDisplayDate(confirmation.checkInDate)} →{" "}
                {formatDisplayDate(confirmation.checkOutDate)} (
                {confirmation.nights}{" "}
                {confirmation.nights === 1 ? "noche" : "noches"})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Check-In / Check-Out</span>
              <span className="font-mono text-text-primary">
                {hotel.checkInTime} / {hotel.checkOutTime}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-border-soft text-sm">
              <span className="font-semibold text-text-primary">Total</span>
              <span className="font-mono font-bold text-brand-700">
                S/ {confirmation.totalPrice.toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </Modal>
    );
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={`Reservar — ${roomType.name}`}
      subtitle={`Tarifa S/ ${roomType.basePrice.toFixed(2)} por noche · Check-In ${hotel.checkInTime} · Check-Out ${hotel.checkOutTime}`}
      footer={
        <div className="flex items-center justify-between gap-3 w-full">
          <div className="text-left">
            <span className="text-[11px] text-text-tertiary block">
              {nights} {nights === 1 ? "noche" : "noches"}
            </span>
            <span className="font-mono font-bold text-base text-text-primary">
              S/ {totalPrice.toFixed(2)}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="public-booking-form"
              variant="primary"
              loading={loading}
            >
              <FiCheck className="w-4 h-4" />
              <span>Solicitar Reserva</span>
            </Button>
          </div>
        </div>
      }
    >
      <form
        id="public-booking-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        {serverError && (
          <div className="p-3 rounded-xl bg-danger-bg border border-danger-border text-danger-text text-xs font-medium flex items-start gap-2">
            <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        {/* Fechas y huéspedes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-bg-surface border border-border-default">
          <div>
            <Label htmlFor="pubCheckIn" required>
              Llegada
            </Label>
            <Input
              id="pubCheckIn"
              type="date"
              value={checkInDate}
              onChange={(e) => {
                setCheckInDate(e.target.value);
                if (errors.checkInDate)
                  setErrors((p) => ({ ...p, checkInDate: "" }));
              }}
              error={errors.checkInDate}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="pubCheckOut" required>
              Salida
            </Label>
            <Input
              id="pubCheckOut"
              type="date"
              min={checkInDate}
              value={checkOutDate}
              onChange={(e) => {
                setCheckOutDate(e.target.value);
                if (errors.checkOutDate)
                  setErrors((p) => ({ ...p, checkOutDate: "" }));
              }}
              error={errors.checkOutDate}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="pubGuests" required>
              Huéspedes
            </Label>
            <div className="mt-1">
              <Select
                id="pubGuests"
                value={numberOfGuests}
                onValueChange={setNumberOfGuests}
                options={guestOptions}
                maxVisibleItems={3}
                error={errors.numberOfGuests}
              />
            </div>
          </div>
        </div>

        {/* Documento */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="pubDocType" required>
              Tipo de documento
            </Label>
            <div className="mt-1">
              <Select
                id="pubDocType"
                value={documentType}
                onValueChange={(v) => setDocumentType(v as PublicDocumentType)}
                options={DOC_OPTIONS}
                maxVisibleItems={3}
              />
            </div>
          </div>
          <div>
            <Label htmlFor="pubDocNum" required>
              Número de documento
            </Label>
            <Input
              id="pubDocNum"
              placeholder="Ej: 72345678"
              value={documentNumber}
              onChange={(e) => {
                setDocumentNumber(e.target.value);
                if (errors.documentNumber)
                  setErrors((p) => ({ ...p, documentNumber: "" }));
              }}
              error={errors.documentNumber}
              className="mt-1 font-mono"
            />
          </div>
        </div>

        {/* Nombres y apellidos */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="pubFirstName" required>
              Nombres
            </Label>
            <Input
              id="pubFirstName"
              placeholder="Ej: Juan Carlos"
              value={firstName}
              onChange={(e) => {
                setFirstName(e.target.value);
                if (errors.firstName)
                  setErrors((p) => ({ ...p, firstName: "" }));
              }}
              error={errors.firstName}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="pubLastName" required>
              Apellidos
            </Label>
            <Input
              id="pubLastName"
              placeholder="Ej: Pérez Morales"
              value={lastName}
              onChange={(e) => {
                setLastName(e.target.value);
                if (errors.lastName) setErrors((p) => ({ ...p, lastName: "" }));
              }}
              error={errors.lastName}
              className="mt-1"
            />
          </div>
        </div>

        {/* Contacto */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="pubPhone" required>
              Teléfono / WhatsApp
            </Label>
            <Input
              id="pubPhone"
              type="tel"
              placeholder="Ej: 987 654 321"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (errors.phone) setErrors((p) => ({ ...p, phone: "" }));
              }}
              error={errors.phone}
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="pubEmail">Correo electrónico (opcional)</Label>
            <Input
              id="pubEmail"
              type="email"
              placeholder="nombre@correo.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (errors.email) setErrors((p) => ({ ...p, email: "" }));
              }}
              error={errors.email}
              className="mt-1"
            />
          </div>
        </div>

        {/* Petición especial */}
        <div>
          <Label htmlFor="pubNotes">Petición especial (opcional)</Label>
          <Textarea
            id="pubNotes"
            rows={2}
            placeholder="Ej: Hora estimada de llegada, cama adicional, comprobante con factura..."
            value={clientNotes}
            onChange={(e) => setClientNotes(e.target.value)}
            error={errors.clientNotes}
            className="mt-1"
          />
        </div>

        <p className="text-[11px] text-text-tertiary flex items-center gap-1.5">
          <FiCalendar className="w-3.5 h-3.5 shrink-0" />
          <span>
            Sin cobro en línea. Confirmarás tu reserva directamente con recepción
            al finalizar.
          </span>
        </p>
      </form>
    </Modal>
  );
}
