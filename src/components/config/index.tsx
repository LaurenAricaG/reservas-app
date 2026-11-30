"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FiSave,
  FiAlertCircle,
  FiHome,
  FiPhone,
  FiClock,
  FiFileText,
  FiImage,
} from "react-icons/fi";
import PageHeader from "../ui/PageHeader";
import { Button, Input, Label, Textarea } from "../ui";
import { hotelConfigSchema } from "@/lib/config/schema";
import { updateHotelConfigAction } from "@/lib/config/actions";
import { hasPermission } from "@/utils/permissions.utils";
import type {
  SerializedHotelConfig,
  SerializedReceiptSeries,
} from "@/types/config";

interface HotelConfigManagementProps {
  initialConfig: SerializedHotelConfig;
  receiptSeries: SerializedReceiptSeries[];
  permissions: string[];
  userRole?: string | null;
}

const RECEIPT_LABEL: Record<string, string> = {
  TICKET: "Ticket / Constancia",
  BOLETA: "Boleta de Venta",
  FACTURA: "Factura Electrónica",
};

export default function HotelConfigManagement({
  initialConfig,
  receiptSeries,
  permissions,
  userRole,
}: HotelConfigManagementProps) {
  const router = useRouter();

  const [name, setName] = useState(initialConfig.name);
  const [ruc, setRuc] = useState(initialConfig.ruc || "");
  const [address, setAddress] = useState(initialConfig.address || "");
  const [description, setDescription] = useState(
    initialConfig.description || "",
  );
  const [logoUrl, setLogoUrl] = useState(initialConfig.logoUrl || "");

  const [phone, setPhone] = useState(initialConfig.phone || "");
  const [whatsapp, setWhatsapp] = useState(initialConfig.whatsapp || "");
  const [email, setEmail] = useState(initialConfig.email || "");
  const [checkInTime, setCheckInTime] = useState(initialConfig.checkInTime);
  const [checkOutTime, setCheckOutTime] = useState(initialConfig.checkOutTime);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const canEdit = hasPermission(
    permissions,
    ["config:update", "config:manage", "users:manage"],
    userRole,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const parsed = hotelConfigSchema.safeParse({
      name,
      ruc: ruc || null,
      address: address || null,
      description: description || null,
      logoUrl: logoUrl || null,
      phone: phone || null,
      whatsapp: whatsapp || null,
      email: email || null,
      checkInTime,
      checkOutTime,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        if (field && !nextErrors[field]) nextErrors[field] = issue.message;
      });
      setErrors(nextErrors);
      toast.error("Revisa los campos marcados en el formulario.");
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const res = await updateHotelConfigAction(parsed.data);
      if (res.success) {
        toast.success(res.message || "Configuración guardada.");
        router.refresh();
      } else {
        if (res.errors) setErrors(res.errors);
        if (res.message) setServerError(res.message);
      }
    } catch (err) {
      console.error(err);
      setServerError("Ocurrió un error inesperado al guardar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Configuración del Hotel"
        subtitle="Datos comerciales, información de contacto, horarios oficiales de Check-In/Out y series de comprobantes."
        breadcrumbs={[
          { label: "admin", href: "/admin" },
          { label: "configuración" },
        ]}
        action={
          canEdit ? (
            <Button
              type="submit"
              form="hotel-config-form"
              variant="primary"
              loading={loading}
              className="shadow-2xs font-semibold"
            >
              <FiSave className="w-4 h-4" />
              <span>Guardar Cambios</span>
            </Button>
          ) : null
        }
      />

      <form
        id="hotel-config-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        {serverError && (
          <div className="p-3.5 rounded-xl bg-danger-bg border border-danger-border text-danger-text text-xs font-medium flex items-start gap-2">
            <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Tarjeta 1: Identidad y Facturación */}
          <div className="bg-bg-card border border-border-default/80 rounded-2xl shadow-xs p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border-soft">
              <div className="w-8 h-8 rounded-lg bg-brand-50 border border-brand-200/60 text-brand-600 flex items-center justify-center shrink-0">
                <FiHome className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text-primary">
                  Identidad y Facturación
                </h2>
                <p className="text-xs text-text-secondary">
                  Nombre comercial, RUC y datos para comprobantes.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="hotelName" required>
                  Nombre del Hotel
                </Label>
                <Input
                  id="hotelName"
                  type="text"
                  placeholder="Ej: Hotel Party"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (errors.name) setErrors((p) => ({ ...p, name: "" }));
                  }}
                  disabled={!canEdit}
                  error={errors.name}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="hotelRuc">RUC (11 dígitos)</Label>
                <Input
                  id="hotelRuc"
                  type="text"
                  maxLength={11}
                  placeholder="Ej: 20601234567"
                  value={ruc}
                  onChange={(e) => {
                    setRuc(e.target.value.replace(/\D/g, ""));
                    if (errors.ruc) setErrors((p) => ({ ...p, ruc: "" }));
                  }}
                  disabled={!canEdit}
                  error={errors.ruc}
                  className="mt-1 font-mono"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="hotelAddress">Dirección física</Label>
              <Input
                id="hotelAddress"
                type="text"
                placeholder="Ej: Av. Principal 123, Chiclayo, Perú"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                disabled={!canEdit}
                error={errors.address}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="hotelDesc">Descripción / Presentación</Label>
              <Textarea
                id="hotelDesc"
                rows={3}
                placeholder="Breve reseña del hotel para la web pública y comprobantes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={!canEdit}
                error={errors.description}
                className="mt-1"
              />
            </div>

            <div>
              <Label htmlFor="hotelLogo">URL del Logo (opcional)</Label>
              <div className="flex items-center gap-3 mt-1">
                <div className="flex-1">
                  <Input
                    id="hotelLogo"
                    type="text"
                    placeholder="https://..."
                    value={logoUrl}
                    onChange={(e) => {
                      setLogoUrl(e.target.value);
                      if (errors.logoUrl) {
                        setErrors((p) => ({ ...p, logoUrl: "" }));
                      }
                    }}
                    disabled={!canEdit}
                    error={errors.logoUrl}
                  />
                </div>
                {logoUrl ? (
                  <div className="w-10 h-10 rounded-xl border border-border-default bg-bg-surface overflow-hidden flex items-center justify-center shrink-0">
                    <img
                      src={logoUrl}
                      alt="Logo preview"
                      className="w-full h-full object-contain"
                    />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-xl border border-dashed border-border-default bg-bg-surface text-text-tertiary flex items-center justify-center shrink-0">
                    <FiImage className="w-4 h-4" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Tarjeta 2: Contacto y Horarios */}
          <div className="bg-bg-card border border-border-default/80 rounded-2xl shadow-xs p-6 space-y-4">
            <div className="flex items-center gap-2.5 pb-3 border-b border-border-soft">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200/60 text-emerald-700 flex items-center justify-center shrink-0">
                <FiPhone className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-text-primary">
                  Contacto y Horarios de Operación
                </h2>
                <p className="text-xs text-text-secondary">
                  Canales de atención y horarios estándar de ingreso y salida.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="hotelPhone">Teléfono de recepción</Label>
                <Input
                  id="hotelPhone"
                  type="text"
                  placeholder="Ej: (074) 223344"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  disabled={!canEdit}
                  error={errors.phone}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="hotelWhatsapp">WhatsApp de reservas</Label>
                <Input
                  id="hotelWhatsapp"
                  type="text"
                  placeholder="Ej: +51 987654321"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  disabled={!canEdit}
                  error={errors.whatsapp}
                  className="mt-1"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="hotelEmail">Correo electrónico de contacto</Label>
              <Input
                id="hotelEmail"
                type="email"
                placeholder="Ej: reservas@hotelparty.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((p) => ({ ...p, email: "" }));
                }}
                disabled={!canEdit}
                error={errors.email}
                className="mt-1"
              />
            </div>

            <div className="pt-2 border-t border-border-soft">
              <h3 className="text-xs font-bold uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-3">
                <FiClock className="w-3.5 h-3.5 text-brand-600" />
                <span>Horarios Estándar</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="checkInTime" required>
                    Hora oficial de Check-In
                  </Label>
                  <Input
                    id="checkInTime"
                    type="time"
                    value={checkInTime}
                    onChange={(e) => setCheckInTime(e.target.value)}
                    disabled={!canEdit}
                    error={errors.checkInTime}
                    className="mt-1 font-mono"
                  />
                </div>

                <div>
                  <Label htmlFor="checkOutTime" required>
                    Hora oficial de Check-Out
                  </Label>
                  <Input
                    id="checkOutTime"
                    type="time"
                    value={checkOutTime}
                    onChange={(e) => setCheckOutTime(e.target.value)}
                    disabled={!canEdit}
                    error={errors.checkOutTime}
                    className="mt-1 font-mono"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </form>

      {/* Tarjeta 3: Series de Comprobantes (Informativo) */}
      <div className="bg-bg-card border border-border-default/80 rounded-2xl shadow-xs p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-border-soft">
          <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200/60 text-amber-700 flex items-center justify-center shrink-0">
            <FiFileText className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-text-primary">
              Series y Correlativos de Comprobantes
            </h2>
            <p className="text-xs text-text-secondary">
              Numeración automática gestionada por el sistema en Reservas,
              Check-In y Check-Out.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {receiptSeries.map((s) => (
            <div
              key={s.id}
              className="p-4 rounded-xl bg-bg-surface/70 border border-border-default flex items-center justify-between gap-3"
            >
              <div>
                <span className="text-xs font-bold text-text-primary block">
                  {RECEIPT_LABEL[s.receiptType] || s.receiptType}
                </span>
                <span className="text-[11px] text-text-tertiary">
                  Serie activa: <strong className="font-mono">{s.series}</strong>
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] uppercase font-semibold text-text-tertiary block">
                  Último emitido
                </span>
                <span className="font-mono font-bold text-xs text-brand-700">
                  {s.series}-{String(s.currentNumber).padStart(8, "0")}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
