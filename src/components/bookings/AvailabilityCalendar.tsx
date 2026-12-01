"use client";

import { useMemo, useState } from "react";
import {
  FiChevronLeft,
  FiChevronRight,
  FiCalendar,
  FiPlus,
  FiHome,
} from "react-icons/fi";
import { Button, Select, type SelectOption } from "@/components/ui";
import type {
  CalendarEventItem,
  SerializedBookingRoomOption,
} from "@/types/bookings";

interface AvailabilityCalendarProps {
  rooms: SerializedBookingRoomOption[];
  events: CalendarEventItem[];
  canCreate: boolean;
  onSelectFreeSlot: (roomId: number, checkInDate: string, checkOutDate: string) => void;
  onSelectBookingEvent: (bookingId: number) => void;
}

const VISIBLE_DAYS = 14;

function startOfLocalDay(date: Date): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addLocalDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function toInputDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDayShort(date: Date): { weekday: string; dayNum: string; month: string } {
  const weekday = new Intl.DateTimeFormat("es-PE", { weekday: "short" })
    .format(date)
    .replace(".", "");
  const dayNum = String(date.getDate()).padStart(2, "0");
  const month = new Intl.DateTimeFormat("es-PE", { month: "short" })
    .format(date)
    .replace(".", "");
  return { weekday, dayNum, month };
}

function formatRangeTitle(start: Date, end: Date): string {
  const fmt = new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return `${fmt.format(start)} — ${fmt.format(end)}`;
}

/**
 * Determina si un evento ocupa la noche correspondiente a `dayStart` (YYYY-MM-DD).
 * Regla hotelera: check-in es inclusivo y check-out es exclusivo (sale a las 12:00,
 * dejando esa misma tarde libre para el siguiente huésped a las 14:00).
 * Si entrada y salida caen el mismo día (estancia por horas / day-use), ocupa ese día.
 */
function eventOccupiesDay(event: CalendarEventItem, dayStart: Date): boolean {
  const startDay = startOfLocalDay(new Date(event.startDate));
  const endDay = startOfLocalDay(new Date(event.endDate));
  const dayMs = dayStart.getTime();

  if (startDay.getTime() === endDay.getTime()) {
    return dayMs === startDay.getTime();
  }
  return dayMs >= startDay.getTime() && dayMs < endDay.getTime();
}

export default function AvailabilityCalendar({
  rooms,
  events,
  canCreate,
  onSelectFreeSlot,
  onSelectBookingEvent,
}: AvailabilityCalendarProps) {
  const today = useMemo(() => startOfLocalDay(new Date()), []);
  const [startDate, setStartDate] = useState<Date>(() => startOfLocalDay(new Date()));
  const [floorFilter, setFloorFilter] = useState("all");

  const days = useMemo(
    () => Array.from({ length: VISIBLE_DAYS }, (_, i) => addLocalDays(startDate, i)),
    [startDate],
  );

  const floorOptions: SelectOption[] = useMemo(() => {
    const uniqueFloors = Array.from(new Set(rooms.map((r) => r.floorName)));
    return [
      { value: "all", label: "Todos los pisos" },
      ...uniqueFloors.map((f) => ({ value: f, label: f })),
    ];
  }, [rooms]);

  const filteredRooms = useMemo(() => {
    if (floorFilter === "all") return rooms;
    return rooms.filter((r) => r.floorName === floorFilter);
  }, [rooms, floorFilter]);

  // Agrupar eventos por roomId para acceso O(1)
  const eventsByRoom = useMemo(() => {
    const map = new Map<number, CalendarEventItem[]>();
    for (const ev of events) {
      if (!map.has(ev.roomId)) map.set(ev.roomId, []);
      map.get(ev.roomId)!.push(ev);
    }
    return map;
  }, [events]);

  const handlePrev = () => setStartDate((prev) => addLocalDays(prev, -7));
  const handleNext = () => setStartDate((prev) => addLocalDays(prev, 7));
  const handleToday = () => setStartDate(today);

  return (
    <div className="bg-bg-card border border-border-default rounded-2xl shadow-xs">
      {/* Barra superior del calendario */}
      <div className="p-4 border-b border-border-default flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 bg-bg-surface border border-border-default rounded-xl p-1">
            <Button size="sm" variant="ghost" onClick={handlePrev} title="Semana anterior">
              <FiChevronLeft className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="ghost" onClick={handleToday}>
              <FiCalendar className="w-3.5 h-3.5" />
              <span>Hoy</span>
            </Button>
            <Button size="sm" variant="ghost" onClick={handleNext} title="Semana siguiente">
              <FiChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <span className="text-xs font-bold text-text-primary px-2">
            {formatRangeTitle(days[0], days[days.length - 1])}
          </span>

          <div className="w-44">
            <Select
              value={floorFilter}
              onChange={(e) => setFloorFilter(e.target.value)}
              options={floorOptions}
              maxVisibleItems={3}
            />
          </div>
        </div>

        {/* Leyenda */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-rose-100 border border-rose-300" />
            Ocupada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-emerald-100 border border-emerald-300" />
            Confirmada
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-amber-100 border border-amber-300" />
            Pendiente
          </span>
          {canCreate && (
            <span className="inline-flex items-center gap-1.5 text-brand-700 font-semibold">
              <span className="w-3 h-3 rounded-sm bg-bg-surface border border-dashed border-brand-400" />
              Libre (clic para reservar)
            </span>
          )}
        </div>
      </div>

      {/* Matriz Habitaciones × Días */}
      {filteredRooms.length === 0 ? (
        <div className="p-12 text-center text-xs text-text-tertiary">
          No hay habitaciones disponibles para mostrar en el calendario.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse min-w-225">
            <thead>
              <tr className="bg-bg-surface/70 border-b border-border-default">
                <th className="sticky left-0 z-10 bg-bg-surface text-left px-4 py-3 text-[11px] font-bold uppercase tracking-wider text-text-secondary border-r border-border-default w-48">
                  Habitación
                </th>
                {days.map((day) => {
                  const { weekday, dayNum, month } = formatDayShort(day);
                  const isToday = day.getTime() === today.getTime();
                  const isWeekend = day.getDay() === 0 || day.getDay() === 6;

                  return (
                    <th
                      key={toInputDate(day)}
                      className={`px-1.5 py-2.5 text-center border-r border-border-soft last:border-r-0 min-w-16 ${
                        isToday
                          ? "bg-brand-50/80 text-brand-700"
                          : isWeekend
                            ? "bg-bg-surface/90 text-text-secondary"
                            : "text-text-secondary"
                      }`}
                    >
                      <div className="text-[10px] uppercase font-semibold tracking-wider">
                        {weekday}
                      </div>
                      <div
                        className={`text-xs font-bold mt-0.5 ${
                          isToday ? "text-brand-700" : "text-text-primary"
                        }`}
                      >
                        {dayNum}
                      </div>
                      <div className="text-[9px] uppercase text-text-tertiary">
                        {month}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-border-soft">
              {filteredRooms.map((room) => {
                const roomEvents = eventsByRoom.get(room.id) ?? [];

                return (
                  <tr key={room.id} className="hover:bg-bg-surface/30 transition-colors">
                    {/* Columna fija de Habitación */}
                    <td className="sticky left-0 z-10 bg-bg-card px-4 py-2.5 border-r border-border-default">
                      <div className="flex items-center gap-2">
                        <span className="w-7 h-7 rounded-lg bg-brand-50 border border-brand-200/60 text-brand-700 flex items-center justify-center shrink-0">
                          <FiHome className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-text-primary">
                            Hab. {room.number}
                          </div>
                          <div className="text-[10px] text-text-tertiary truncate max-w-30">
                            {room.roomTypeName} · S/ {room.basePrice.toFixed(0)}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Celdas por día */}
                    {days.map((day) => {
                      const dayKey = toInputDate(day);
                      const isToday = day.getTime() === today.getTime();
                      const isPast = day.getTime() < today.getTime();

                      // Priorizar estadía activa sobre reserva si coincidieran
                      const matchingEvents = roomEvents.filter((ev) =>
                        eventOccupiesDay(ev, day),
                      );
                      const activeEvent =
                        matchingEvents.find((e) => e.kind === "STAY") ??
                        matchingEvents[0] ??
                        null;

                      if (activeEvent) {
                        const isStay = activeEvent.kind === "STAY";
                        const isConfirmed = activeEvent.status === "CONFIRMED";
                        const firstName = activeEvent.guestFullName.split(" ")[0];
                        const isStartDay =
                          startOfLocalDay(new Date(activeEvent.startDate)).getTime() ===
                          day.getTime();

                        const cellStyle = isStay
                          ? "bg-rose-100 border-rose-300 text-rose-800"
                          : isConfirmed
                            ? "bg-emerald-100 border-emerald-300 text-emerald-800 hover:bg-emerald-200/80"
                            : "bg-amber-100 border-amber-300 text-amber-800 hover:bg-amber-200/80";

                        const statusText = isStay
                          ? "Estadía activa"
                          : isConfirmed
                            ? "Reserva confirmada"
                            : "Reserva pendiente";

                        return (
                          <td
                            key={dayKey}
                            className={`p-1 border-r border-border-soft last:border-r-0 ${
                              isToday ? "bg-brand-50/30" : ""
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (!isStay) {
                                  onSelectBookingEvent(activeEvent.id);
                                }
                              }}
                              title={`${statusText} · ${activeEvent.code} · ${activeEvent.guestFullName}`}
                              className={`w-full h-9 px-1.5 rounded-lg border text-[10px] font-semibold flex flex-col items-center justify-center leading-tight transition ${cellStyle} ${
                                isStay ? "cursor-default" : "cursor-pointer"
                              }`}
                            >
                              <span className="truncate max-w-14">
                                {isStartDay ? firstName : "•"}
                              </span>
                              <span className="text-[9px] opacity-80 truncate max-w-14">
                                {isStartDay
                                  ? isStay
                                    ? "Ocup."
                                    : isConfirmed
                                      ? "Conf."
                                      : "Pend."
                                  : activeEvent.code.slice(-4)}
                              </span>
                            </button>
                          </td>
                        );
                      }

                      // Celda LIBRE
                      const canBookCell = canCreate && !isPast;
                      return (
                        <td
                          key={dayKey}
                          className={`p-1 border-r border-border-soft last:border-r-0 ${
                            isToday ? "bg-brand-50/30" : ""
                          }`}
                        >
                          {canBookCell ? (
                            <button
                              type="button"
                              onClick={() =>
                                onSelectFreeSlot(
                                  room.id,
                                  dayKey,
                                  toInputDate(addLocalDays(day, 1)),
                                )
                              }
                              title={`Libre — Clic para reservar Hab. ${room.number} el ${dayKey}`}
                              className="w-full h-9 rounded-lg border border-transparent hover:border-dashed hover:border-brand-400 hover:bg-brand-50/60 text-transparent hover:text-brand-600 flex items-center justify-center transition cursor-pointer"
                            >
                              <FiPlus className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <div className="w-full h-9 rounded-lg bg-bg-surface/30" />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
