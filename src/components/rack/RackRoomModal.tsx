"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FiCalendar,
  FiClock,
  FiLogIn,
  FiLogOut,
  FiUsers,
  FiAlertTriangle,
  FiCheckCircle,
  FiTool,
  FiShoppingBag,
} from "react-icons/fi";
import { MdCleaningServices } from "react-icons/md";
import { Modal, Button, Badge } from "@/components/ui";
import { markRoomCleanAction } from "@/lib/room/clean.actions";
import type { SerializedRackRoom } from "@/types/rack";
import type { RoomStatus } from "@/types/rooms";

interface RackRoomModalProps {
  room: SerializedRackRoom | null;
  onClose: () => void;
  canClean: boolean;
  canCheckIn: boolean;
  canCheckOut: boolean;
  canBook: boolean;
  canEditRoom: boolean;
  onCleaned: () => void;
}

const STATUS_META: Record<
  RoomStatus,
  {
    label: string;
    variant: "available" | "occupied" | "reserved" | "cleaning" | "maintenance";
  }
> = {
  AVAILABLE: { label: "● Disponible", variant: "available" },
  OCCUPIED: { label: "● Ocupada", variant: "occupied" },
  RESERVED: { label: "● Reservada", variant: "reserved" },
  CLEANING: { label: "● En Limpieza", variant: "cleaning" },
  MAINTENANCE: { label: "● Fuera de Servicio", variant: "maintenance" },
};

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default function RackRoomModal({
  room,
  onClose,
  canClean,
  canCheckIn,
  canCheckOut,
  canBook,
  canEditRoom,
  onCleaned,
}: RackRoomModalProps) {
  const router = useRouter();
  const [loadingClean, setLoadingClean] = useState(false);

  if (!room) return null;

  const statusMeta = STATUS_META[room.status];

  const handleMarkClean = async () => {
    setLoadingClean(true);
    try {
      const res = await markRoomCleanAction(room.id);
      if (res.success) {
        toast.success(res.message || "Habitación marcada como limpia.");
        onClose();
        onCleaned();
      } else {
        toast.error(res.message || "No se pudo actualizar la habitación.");
      }
    } catch {
      toast.error("Error de conexión al marcar la habitación como limpia.");
    } finally {
      setLoadingClean(false);
    }
  };

  const navigateTo = (href: string) => {
    onClose();
    router.push(href);
  };

  const isStayOverdue =
    room.activeStay &&
    new Date(room.activeStay.expectedCheckOut).getTime() < Date.now();

  return (
    <Modal
      isOpen={Boolean(room)}
      onClose={onClose}
      size="md"
      title={`Habitación ${room.number} · ${room.roomTypeName}`}
      subtitle={`${room.floorName} · Tarifa S/ ${room.basePrice.toFixed(2)}/noche${room.hourlyPrice ? ` · Horas S/ ${room.hourlyPrice.toFixed(2)}` : ""}`}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2 w-full">
          <Button variant="secondary" onClick={onClose} disabled={loadingClean}>
            Cerrar
          </Button>

          {room.status === "CLEANING" && canClean && (
            <Button
              variant="primary"
              onClick={handleMarkClean}
              loading={loadingClean}
            >
              <FiCheckCircle className="w-4 h-4" />
              <span>Marcar Limpia</span>
            </Button>
          )}

          {room.status === "AVAILABLE" && canBook && (
            <Button
              variant="outline"
              onClick={() => navigateTo("/admin/reservas")}
            >
              <FiCalendar className="w-4 h-4" />
              <span>Crear Reserva</span>
            </Button>
          )}

          {room.status === "AVAILABLE" && canCheckIn && (
            <Button
              variant="primary"
              onClick={() => navigateTo("/admin/check-in")}
            >
              <FiLogIn className="w-4 h-4" />
              <span>Ir a Check-In</span>
            </Button>
          )}

          {room.status === "RESERVED" && canBook && (
            <Button
              variant="outline"
              onClick={() => navigateTo("/admin/reservas")}
            >
              <FiCalendar className="w-4 h-4" />
              <span>Ver en Reservas</span>
            </Button>
          )}

          {room.status === "RESERVED" && canCheckIn && (
            <Button
              variant="primary"
              onClick={() => navigateTo("/admin/check-in")}
            >
              <FiLogIn className="w-4 h-4" />
              <span>Realizar Check-In</span>
            </Button>
          )}

          {room.status === "OCCUPIED" && canCheckIn && (
            <Button
              variant="outline"
              onClick={() => navigateTo("/admin/check-in")}
            >
              <FiShoppingBag className="w-4 h-4" />
              <span>Consumos / Abonos</span>
            </Button>
          )}

          {room.status === "OCCUPIED" && canCheckOut && (
            <Button
              variant="primary"
              onClick={() => navigateTo("/admin/check-out")}
            >
              <FiLogOut className="w-4 h-4" />
              <span>Ir a Check-Out</span>
            </Button>
          )}

          {room.status === "MAINTENANCE" && canEditRoom && (
            <Button
              variant="outline"
              onClick={() => navigateTo("/admin/habitaciones")}
            >
              <FiTool className="w-4 h-4" />
              <span>Gestionar en Habitaciones</span>
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Resumen de habitación */}
        <div className="p-3.5 rounded-xl bg-bg-surface border border-border-default flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs text-text-secondary">
            <span className="inline-flex items-center gap-1.5 font-semibold text-text-primary">
              <FiUsers className="w-4 h-4 text-brand-600" />
              Aforo máx.: {room.maxGuests} pers.
            </span>
          </div>
          <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
        </div>

        {/* Estado: OCUPADA */}
        {room.status === "OCCUPIED" && room.activeStay && (
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-rose-50/50 border border-rose-200/70 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-text-primary">
                  Estadía {room.activeStay.code}
                </span>
                {isStayOverdue && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700">
                    <FiAlertTriangle className="w-3.5 h-3.5" />
                    Salida vencida
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-rose-200/50">
                <div>
                  <span className="text-text-tertiary block text-[11px]">
                    Huésped Titular
                  </span>
                  <span className="font-semibold text-text-primary text-sm">
                    {room.activeStay.guestFullName}
                  </span>
                  <span className="block font-mono text-[11px] text-text-secondary">
                    {room.activeStay.guestDocument}
                  </span>
                </div>

                <div>
                  <span className="text-text-tertiary block text-[11px]">
                    Horario de Estadía
                  </span>
                  <span className="flex items-center gap-1 font-medium text-text-primary">
                    <FiClock className="w-3.5 h-3.5 text-brand-600" />
                    Ingreso: {formatDateTime(room.activeStay.checkInAt)}
                  </span>
                  <span className="block text-[11px] text-text-secondary mt-0.5">
                    Salida est.: {formatDateTime(room.activeStay.expectedCheckOut)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-bg-surface border border-border-default">
                <span className="text-[11px] text-text-tertiary block">
                  Total Cuenta
                </span>
                <span className="font-mono font-bold text-sm text-text-primary">
                  S/ {room.activeStay.totalAmount.toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-bg-surface border border-border-default">
                <span className="text-[11px] text-text-tertiary block">
                  Pagado
                </span>
                <span className="font-mono font-bold text-sm text-emerald-700">
                  S/ {room.activeStay.totalPaid.toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-bg-surface border border-border-default">
                <span className="text-[11px] text-text-tertiary block">
                  Saldo Pend.
                </span>
                <span
                  className={`font-mono font-bold text-sm ${
                    room.activeStay.pendingBalance > 0
                      ? "text-amber-700"
                      : "text-emerald-700"
                  }`}
                >
                  S/ {room.activeStay.pendingBalance.toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Estado: RESERVADA */}
        {room.status === "RESERVED" && room.upcomingBooking && (
          <div className="p-4 rounded-xl bg-amber-50/50 border border-amber-200/70 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono font-bold text-text-primary">
                Reserva {room.upcomingBooking.code}
              </span>
              <span className="text-[11px] font-semibold text-amber-800">
                {room.upcomingBooking.origin === "WEB" ? "Reserva Web" : "Recepción"}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-amber-200/50">
              <div>
                <span className="text-text-tertiary block text-[11px]">
                  Huésped
                </span>
                <span className="font-semibold text-text-primary text-sm">
                  {room.upcomingBooking.guestFullName}
                </span>
                <span className="block font-mono text-[11px] text-text-secondary">
                  {room.upcomingBooking.guestDocument}
                </span>
              </div>

              <div>
                <span className="text-text-tertiary block text-[11px]">
                  Llegada / Salida
                </span>
                <span className="block font-medium text-text-primary">
                  {formatDateTime(room.upcomingBooking.checkInDate)}
                </span>
                <span className="block text-[11px] text-text-secondary">
                  → {formatDateTime(room.upcomingBooking.checkOutDate)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-amber-200/50 font-mono">
              <span className="text-text-secondary">
                Total:{" "}
                <strong className="text-text-primary">
                  S/ {room.upcomingBooking.totalPrice.toFixed(2)}
                </strong>
              </span>
              <span className="text-emerald-700 font-semibold">
                Adelanto: S/ {room.upcomingBooking.depositPaid.toFixed(2)}
              </span>
            </div>
          </div>
        )}

        {/* Estado: EN LIMPIEZA */}
        {room.status === "CLEANING" && (
          <div className="p-4 rounded-xl bg-sky-50/70 border border-sky-200 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
              <MdCleaningServices className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-1">
              <p className="font-bold text-text-primary text-sm">
                Habitación pendiente de limpieza
              </p>
              <p className="text-text-secondary">
                {canClean
                  ? "Cuando el personal haya terminado el aseo y desinfección, confirma para pasarla a Disponible."
                  : "Pendiente de confirmación por el personal de limpieza o recepción."}
              </p>
            </div>
          </div>
        )}

        {/* Estado: DISPONIBLE */}
        {room.status === "AVAILABLE" && (
          <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <FiCheckCircle className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-1">
              <p className="font-bold text-text-primary text-sm">
                Lista para alquiler inmediato
              </p>
              <p className="text-text-secondary">
                Esta habitación está limpia y libre para registrar un Check-In directo o asignar una nueva reserva.
              </p>
            </div>
          </div>
        )}

        {/* Estado: FUERA DE SERVICIO */}
        {room.status === "MAINTENANCE" && (
          <div className="p-4 rounded-xl bg-slate-100 border border-slate-200 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
              <FiTool className="w-5 h-5" />
            </div>
            <div className="text-xs space-y-1">
              <p className="font-bold text-text-primary text-sm">
                Habitación fuera de servicio
              </p>
              <p className="text-text-secondary">
                {room.notes || "En mantenimiento. No disponible para alquiler ni reservas."}
              </p>
            </div>
          </div>
        )}

        {/* Notas adicionales si no es mantenimiento */}
        {room.notes && room.status !== "MAINTENANCE" && (
          <div className="p-3 rounded-xl bg-bg-surface border border-border-soft text-xs text-text-secondary">
            <span className="font-semibold text-text-primary">Notas: </span>
            {room.notes}
          </div>
        )}
      </div>
    </Modal>
  );
}
