"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  FiRefreshCw,
  FiLayers,
  FiUsers,
  FiClock,
  FiAlertTriangle,
  FiCheckCircle,
  FiDollarSign,
  FiCalendar,
  FiTool,
  FiHome,
  FiSearch,
} from "react-icons/fi";
import { MdCleaningServices } from "react-icons/md";
import PageHeader from "@/components/ui/PageHeader";
import {
  Button,
  Badge,
  Card,
  Input,
  Select,
  type SelectOption,
} from "@/components/ui";
import RackRoomModal from "./RackRoomModal";
import { markRoomCleanAction } from "@/lib/room/clean.actions";
import { hasPermission } from "@/utils/permissions.utils";
import type {
  RackCashSummary,
  SerializedRackFloor,
  SerializedRackRoom,
} from "@/types/rack";
import type { RoomStatus } from "@/types/rooms";

interface RoomRackProps {
  initialRooms: SerializedRackRoom[];
  floors: SerializedRackFloor[];
  cashSummary: RackCashSummary | null;
  todayArrivalsCount: number;
  permissions: string[];
  userRole?: string | null;
}

const STATUS_STYLE: Record<
  RoomStatus,
  {
    label: string;
    variant: "available" | "occupied" | "reserved" | "cleaning" | "maintenance";
    borderAccent: string;
  }
> = {
  AVAILABLE: {
    label: "● Disponible",
    variant: "available",
    borderAccent: "border-t-emerald-500",
  },
  OCCUPIED: {
    label: "● Ocupada",
    variant: "occupied",
    borderAccent: "border-t-rose-500",
  },
  RESERVED: {
    label: "● Reservada",
    variant: "reserved",
    borderAccent: "border-t-amber-500",
  },
  CLEANING: {
    label: "● En Limpieza",
    variant: "cleaning",
    borderAccent: "border-t-sky-500",
  },
  MAINTENANCE: {
    label: "● Fuera de Servicio",
    variant: "maintenance",
    borderAccent: "border-t-slate-400",
  },
};

function formatShortDateTime(iso: string) {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default function RoomRack({
  initialRooms,
  floors,
  cashSummary,
  todayArrivalsCount,
  permissions,
  userRole,
}: RoomRackProps) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [floorFilter, setFloorFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedRoom, setSelectedRoom] = useState<SerializedRackRoom | null>(
    null,
  );
  const [cleaningRoomId, setCleaningRoomId] = useState<number | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const canClean = hasPermission(
    permissions,
    ["rooms:clean", "rooms:edit"],
    userRole,
  );
  const canCheckIn = hasPermission(
    permissions,
    ["stays:checkin", "stays:read"],
    userRole,
  );
  const canCheckOut = hasPermission(
    permissions,
    ["stays:checkout", "stays:read"],
    userRole,
  );
  const canBook = hasPermission(
    permissions,
    ["bookings:create", "bookings:read"],
    userRole,
  );
  const canEditRoom = hasPermission(
    permissions,
    ["rooms:edit", "rooms:delete"],
    userRole,
  );
  const canViewCash = hasPermission(
    permissions,
    ["cash:read", "cash:open", "cash:close"],
    userRole,
  );

  // Contadores en tiempo real
  const counts = useMemo(() => {
    let available = 0;
    let occupied = 0;
    let reserved = 0;
    let cleaning = 0;
    let maintenance = 0;

    for (const room of initialRooms) {
      if (room.status === "AVAILABLE") available++;
      else if (room.status === "OCCUPIED") occupied++;
      else if (room.status === "RESERVED") reserved++;
      else if (room.status === "CLEANING") cleaning++;
      else if (room.status === "MAINTENANCE") maintenance++;
    }

    return { available, occupied, reserved, cleaning, maintenance };
  }, [initialRooms]);

  // Habitaciones filtradas
  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialRooms.filter((room) => {
      if (floorFilter !== "all" && String(room.floorId) !== floorFilter) {
        return false;
      }
      if (statusFilter !== "all" && room.status !== statusFilter) {
        return false;
      }
      if (q) {
        const matchNumber = room.number.toLowerCase().includes(q);
        const matchType = room.roomTypeName.toLowerCase().includes(q);
        const matchStayGuest = room.activeStay?.guestFullName
          .toLowerCase()
          .includes(q);
        const matchBookingGuest = room.upcomingBooking?.guestFullName
          .toLowerCase()
          .includes(q);
        return matchNumber || matchType || matchStayGuest || matchBookingGuest;
      }
      return true;
    });
  }, [initialRooms, search, floorFilter, statusFilter]);

  // Agrupación por piso respetando el orden numérico
  const roomsByFloor = useMemo(() => {
    const map = new Map<
      number,
      { floorId: number; floorName: string; floorNumber: number; rooms: SerializedRackRoom[] }
    >();

    for (const room of filteredRooms) {
      if (!map.has(room.floorId)) {
        map.set(room.floorId, {
          floorId: room.floorId,
          floorName: room.floorName,
          floorNumber: room.floorNumber,
          rooms: [],
        });
      }
      map.get(room.floorId)!.rooms.push(room);
    }

    return Array.from(map.values()).sort(
      (a, b) => a.floorNumber - b.floorNumber,
    );
  }, [filteredRooms]);

  const floorOptions: SelectOption[] = [
    { value: "all", label: "Todos los pisos" },
    ...floors.map((f) => ({
      value: String(f.id),
      label: `${f.name} (Nivel ${f.number})`,
    })),
  ];

  const statusOptions: SelectOption[] = [
    { value: "all", label: "Todos los estados" },
    { value: "AVAILABLE", label: "Disponible" },
    { value: "OCCUPIED", label: "Ocupada" },
    { value: "RESERVED", label: "Reservada" },
    { value: "CLEANING", label: "En Limpieza" },
    { value: "MAINTENANCE", label: "Fuera de Servicio" },
  ];

  const handleRefresh = () => {
    setIsRefreshing(true);
    router.refresh();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handleQuickClean = async (
    e: React.MouseEvent,
    room: SerializedRackRoom,
  ) => {
    e.stopPropagation();
    setCleaningRoomId(room.id);
    try {
      const res = await markRoomCleanAction(room.id);
      if (res.success) {
        toast.success(res.message || `Habitación ${room.number} limpia.`);
        router.refresh();
      } else {
        toast.error(res.message || "No se pudo marcar como limpia.");
      }
    } catch {
      toast.error("Error de conexión al actualizar la habitación.");
    } finally {
      setCleaningRoomId(null);
    }
  };

  const toggleStatusFilter = (target: RoomStatus) => {
    setStatusFilter((prev) => (prev === target ? "all" : target));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabecera */}
      <PageHeader
        title="Rack de Habitaciones"
        subtitle="Tablero operativo en vivo por piso, estado de habitaciones y acciones rápidas."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Rack de Habitaciones" },
        ]}
        action={
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRefresh}
            loading={isRefreshing}
          >
            <FiRefreshCw className="w-4 h-4" />
            <span>Actualizar</span>
          </Button>
        }
      />

      {/* 4 KPIs Interactivos */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Disponibles */}
        <Card
          onClick={() => toggleStatusFilter("AVAILABLE")}
          className={`p-5 cursor-pointer transition ${
            statusFilter === "AVAILABLE"
              ? "border-emerald-500 ring-2 ring-emerald-100"
              : "hover:border-emerald-300"
          }`}
        >
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
            Disponibles
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-bold text-emerald-700">
              {counts.available}
            </span>
            <Badge variant="available">Libres</Badge>
          </div>
        </Card>

        {/* Ocupadas */}
        <Card
          onClick={() => toggleStatusFilter("OCCUPIED")}
          className={`p-5 cursor-pointer transition ${
            statusFilter === "OCCUPIED"
              ? "border-rose-500 ring-2 ring-rose-100"
              : "hover:border-rose-300"
          }`}
        >
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
            Ocupadas
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-bold text-rose-700">
              {counts.occupied}
            </span>
            <Badge variant="occupied">En Estadía</Badge>
          </div>
        </Card>

        {/* En Limpieza */}
        <Card
          onClick={() => toggleStatusFilter("CLEANING")}
          className={`p-5 cursor-pointer transition ${
            statusFilter === "CLEANING"
              ? "border-sky-500 ring-2 ring-sky-100"
              : "hover:border-sky-300"
          }`}
        >
          <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
            En Limpieza
          </span>
          <div className="flex items-baseline justify-between mt-2">
            <span className="text-3xl font-bold text-sky-700">
              {counts.cleaning}
            </span>
            <Badge variant="cleaning">Pendientes</Badge>
          </div>
        </Card>

        {/* Turno de Caja (si tiene permiso) o Reservadas */}
        {canViewCash && cashSummary ? (
          <Card
            onClick={() => router.push("/admin/caja")}
            className="p-5 cursor-pointer hover:border-brand-300 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
                Turno de Caja
              </span>
              <FiDollarSign className="w-4 h-4 text-brand-600" />
            </div>
            <div className="flex items-baseline justify-between mt-2 gap-2">
              <span className="text-2xl font-bold font-mono text-brand-700 truncate">
                {cashSummary.isOpen
                  ? `S/ ${cashSummary.expectedCash.toFixed(2)}`
                  : "Cerrada"}
              </span>
              <Badge variant={cashSummary.isOpen ? "available" : "neutral"}>
                {cashSummary.isOpen ? "Abierto" : "Sin turno"}
              </Badge>
            </div>
          </Card>
        ) : (
          <Card
            onClick={() => toggleStatusFilter("RESERVED")}
            className={`p-5 cursor-pointer transition ${
              statusFilter === "RESERVED"
                ? "border-amber-500 ring-2 ring-amber-100"
                : "hover:border-amber-300"
            }`}
          >
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Reservadas
            </span>
            <div className="flex items-baseline justify-between mt-2">
              <span className="text-3xl font-bold text-amber-700">
                {counts.reserved}
              </span>
              <Badge variant="reserved">
                {todayArrivalsCount > 0
                  ? `${todayArrivalsCount} hoy`
                  : "Por llegar"}
              </Badge>
            </div>
          </Card>
        )}
      </div>

      {/* Barra de Filtros */}
      <div className="bg-bg-card border border-border-default rounded-2xl shadow-xs p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative w-full sm:w-64">
            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-tertiary pointer-events-none" />
            <Input
              placeholder="Buscar habitación, tipo o huésped..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <div className="w-full sm:w-52">
            <Select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              options={floorOptions}
              maxVisibleItems={3}
            />
          </div>

          <div className="w-full sm:w-48">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={statusOptions}
              maxVisibleItems={3}
            />
          </div>
        </div>

        <div className="text-xs text-text-secondary font-medium shrink-0">
          Mostrando{" "}
          <strong className="text-text-primary">{filteredRooms.length}</strong>{" "}
          de{" "}
          <strong className="text-text-primary">{initialRooms.length}</strong>{" "}
          habitaciones
        </div>
      </div>

      {/* Tablero Agrupado por Piso */}
      {roomsByFloor.length === 0 ? (
        <div className="bg-bg-card border border-border-default rounded-2xl p-12 text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-bg-surface border border-border-default flex items-center justify-center mx-auto text-text-tertiary">
            <FiHome className="w-6 h-6" />
          </div>
          <p className="text-sm font-semibold text-text-primary">
            No se encontraron habitaciones
          </p>
          <p className="text-xs text-text-tertiary">
            Ajusta los filtros de búsqueda, piso o estado para ver resultados.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {roomsByFloor.map((group) => (
            <section key={group.floorId} className="space-y-3">
              {/* Encabezado de Piso */}
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-brand-50 border border-brand-200/70 text-brand-700">
                    <FiLayers className="w-3.5 h-3.5" />
                  </span>
                  <h2 className="text-sm font-bold text-text-primary">
                    {group.floorName}
                  </h2>
                  <span className="text-[11px] font-mono text-text-tertiary bg-bg-surface border border-border-soft px-2 py-0.5 rounded-md">
                    Nivel {group.floorNumber}
                  </span>
                </div>
                <span className="text-xs text-text-tertiary font-medium">
                  {group.rooms.length}{" "}
                  {group.rooms.length === 1 ? "habitación" : "habitaciones"}
                </span>
              </div>

              {/* Grid de Tarjetas de Habitación */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {group.rooms.map((room) => {
                  const style = STATUS_STYLE[room.status];
                  const isOverdue =
                    room.activeStay &&
                    new Date(room.activeStay.expectedCheckOut).getTime() <
                      Date.now();
                  const isCleaningThis = cleaningRoomId === room.id;

                  return (
                    <div
                      key={room.id}
                      onClick={() => setSelectedRoom(room)}
                      className={`bg-bg-card rounded-2xl border border-border-default border-t-4 ${style.borderAccent} p-4 flex flex-col justify-between gap-3 hover:shadow-md hover:border-brand-300 transition cursor-pointer`}
                    >
                      {/* Cabecera de tarjeta */}
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-xl font-black text-text-primary tracking-tight">
                              Hab. {room.number}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-text-secondary truncate">
                            {room.roomTypeName}
                          </p>
                        </div>
                        <Badge variant={style.variant} size="sm">
                          {style.label}
                        </Badge>
                      </div>

                      {/* Cuerpo contextual según estado */}
                      <div className="text-xs space-y-1.5 min-h-13">
                        {room.status === "AVAILABLE" && (
                          <div className="flex items-center justify-between text-text-secondary pt-1">
                            <span className="inline-flex items-center gap-1">
                              <FiUsers className="w-3.5 h-3.5 text-text-tertiary" />
                              Máx. {room.maxGuests} pers.
                            </span>
                            <span className="font-mono font-bold text-brand-700">
                              S/ {room.basePrice.toFixed(2)}/n
                            </span>
                          </div>
                        )}

                        {room.status === "OCCUPIED" && room.activeStay && (
                          <>
                            <p className="font-semibold text-text-primary truncate">
                              {room.activeStay.guestFullName}
                            </p>
                            <div className="flex items-center justify-between gap-2 text-[11px]">
                              <span className="inline-flex items-center gap-1 text-text-secondary truncate">
                                <FiClock className="w-3 h-3 shrink-0 text-text-tertiary" />
                                {formatShortDateTime(
                                  room.activeStay.expectedCheckOut,
                                )}
                              </span>
                              {room.activeStay.pendingBalance > 0 ? (
                                <span className="font-mono font-semibold text-amber-700 shrink-0">
                                  Pend. S/{" "}
                                  {room.activeStay.pendingBalance.toFixed(2)}
                                </span>
                              ) : (
                                <span className="font-semibold text-emerald-700 shrink-0">
                                  Pagado
                                </span>
                              )}
                            </div>
                            {isOverdue && (
                              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700">
                                <FiAlertTriangle className="w-3 h-3 shrink-0" />
                                <span>Salida vencida</span>
                              </div>
                            )}
                          </>
                        )}

                        {room.status === "RESERVED" && room.upcomingBooking && (
                          <>
                            <p className="font-semibold text-text-primary truncate">
                              {room.upcomingBooking.guestFullName}
                            </p>
                            <div className="flex items-center justify-between gap-2 text-[11px] text-text-secondary">
                              <span className="inline-flex items-center gap-1 truncate">
                                <FiCalendar className="w-3 h-3 shrink-0 text-amber-600" />
                                {formatShortDateTime(
                                  room.upcomingBooking.checkInDate,
                                )}
                              </span>
                              <span className="font-mono text-emerald-700 font-semibold shrink-0">
                                Adel. S/{" "}
                                {room.upcomingBooking.depositPaid.toFixed(2)}
                              </span>
                            </div>
                          </>
                        )}

                        {room.status === "CLEANING" && (
                          <div className="flex items-center gap-1.5 text-sky-700 font-medium pt-1">
                            <MdCleaningServices className="w-4 h-4 shrink-0" />
                            <span>Pendiente de aseo</span>
                          </div>
                        )}

                        {room.status === "MAINTENANCE" && (
                          <div className="flex items-start gap-1.5 text-text-secondary pt-1">
                            <FiTool className="w-3.5 h-3.5 shrink-0 mt-0.5 text-text-tertiary" />
                            <span className="line-clamp-2">
                              {room.notes || "En mantenimiento"}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Pie de tarjeta */}
                      <div className="pt-2.5 border-t border-border-soft flex items-center justify-between gap-2">
                        {room.status === "CLEANING" && canClean ? (
                          <Button
                            size="sm"
                            variant="primary"
                            className="w-full"
                            loading={isCleaningThis}
                            onClick={(e) => handleQuickClean(e, room)}
                          >
                            <FiCheckCircle className="w-3.5 h-3.5" />
                            <span>Marcar Limpia</span>
                          </Button>
                        ) : (
                          <>
                            <span className="text-[11px] text-text-tertiary font-mono">
                              {room.activeStay
                                ? room.activeStay.code
                                : room.upcomingBooking
                                  ? room.upcomingBooking.code
                                  : `S/ ${room.basePrice.toFixed(2)}`}
                            </span>
                            <span className="text-xs font-semibold text-brand-600">
                              Ver detalle →
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Modal de detalle y acciones rápidas */}
      <RackRoomModal
        room={selectedRoom}
        onClose={() => setSelectedRoom(null)}
        canClean={canClean}
        canCheckIn={canCheckIn}
        canCheckOut={canCheckOut}
        canBook={canBook}
        canEditRoom={canEditRoom}
        onCleaned={() => router.refresh()}
      />
    </div>
  );
}
