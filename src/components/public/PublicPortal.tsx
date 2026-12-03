"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { FiMessageCircle } from "react-icons/fi";
import { Button, Input, Select, type SelectOption } from "@/components/ui";
import PublicBookingModal from "./PublicBookingModal";
import { checkPublicAvailabilityAction } from "@/lib/public/actions";
import type {
  PublicAvailabilityMap,
  PublicHotelInfo,
  PublicRoomTypeItem,
} from "@/types/public";

interface PublicPortalProps {
  hotel: PublicHotelInfo;
  roomTypes: PublicRoomTypeItem[];
  initialAvailability: PublicAvailabilityMap;
  defaultCheckIn: string;
  defaultCheckOut: string;
}

const GUEST_FILTER_OPTIONS: SelectOption[] = [
  { value: "1", label: "1 huésped" },
  { value: "2", label: "2 huéspedes" },
  { value: "3", label: "3 huéspedes" },
  { value: "4", label: "4 huéspedes" },
];

function buildWhatsAppLink(phone: string, text: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

function calcNights(from: string, to: string): number {
  const start = new Date(`${from}T00:00:00`);
  const end = new Date(`${to}T00:00:00`);
  const diff = Math.round(
    (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24),
  );
  return Math.max(1, diff);
}

function formatShortRange(from: string, to: string): string {
  const d1 = new Date(`${from}T12:00:00`);
  const d2 = new Date(`${to}T12:00:00`);
  if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return "";
  const fDay = new Intl.DateTimeFormat("es-PE", { day: "2-digit" });
  const fDayMonth = new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
  });
  if (d1.getMonth() === d2.getMonth()) {
    return `${fDay.format(d1)} – ${fDayMonth.format(d2)}`;
  }
  return `${fDayMonth.format(d1)} – ${fDayMonth.format(d2)}`;
}

export default function PublicPortal({
  hotel,
  roomTypes,
  initialAvailability,
  defaultCheckIn,
  defaultCheckOut,
}: PublicPortalProps) {
  const [checkInDate, setCheckInDate] = useState(defaultCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(defaultCheckOut);
  const [guests, setGuests] = useState("2");
  const [availability, setAvailability] =
    useState<PublicAvailabilityMap>(initialAvailability);
  const [searching, setSearching] = useState(false);
  const [roomFilter, setRoomFilter] = useState<"ALL" | "AVAILABLE">("ALL");

  const [selectedRoomType, setSelectedRoomType] =
    useState<PublicRoomTypeItem | null>(null);

  const numericGuests = Number(guests) || 1;
  const nights = useMemo(
    () => calcNights(checkInDate, checkOutDate),
    [checkInDate, checkOutDate],
  );
  const shortRangeLabel = useMemo(
    () => formatShortRange(checkInDate, checkOutDate),
    [checkInDate, checkOutDate],
  );

  const minNightlyPrice = useMemo(() => {
    if (roomTypes.length === 0) return 0;
    return Math.min(...roomTypes.map((r) => r.basePrice));
  }, [roomTypes]);

  const minHourlyPrice = useMemo(() => {
    const hourlyPrices = roomTypes
      .map((r) => r.hourlyPrice)
      .filter((p): p is number => p !== null && p > 0);
    if (hourlyPrices.length === 0) return null;
    return Math.min(...hourlyPrices);
  }, [roomTypes]);

  const heroImage = "/images/hotel-hero.jpg";

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInDate || !checkOutDate || checkOutDate <= checkInDate) {
      toast.error("La fecha de salida debe ser posterior a la llegada.");
      return;
    }

    setSearching(true);
    try {
      const res = await checkPublicAvailabilityAction({
        checkInDate,
        checkOutDate,
        guests: numericGuests,
      });
      if (res.success && res.availability) {
        setAvailability(res.availability);
        const section = document.getElementById("habitaciones");
        section?.scrollIntoView({ behavior: "smooth", block: "start" });
      } else {
        toast.error(res.message || "No se pudo consultar disponibilidad.");
      }
    } catch {
      toast.error("Error de conexión al consultar disponibilidad.");
    } finally {
      setSearching(false);
    }
  };

  const refreshAvailability = async () => {
    const res = await checkPublicAvailabilityAction({
      checkInDate,
      checkOutDate,
      guests: numericGuests,
    });
    if (res.success && res.availability) {
      setAvailability(res.availability);
    }
  };

  const visibleRoomTypes = useMemo(() => {
    return roomTypes.filter((rt) => {
      if (rt.maxGuests < numericGuests) return false;
      if (roomFilter === "AVAILABLE") {
        return (availability[rt.id]?.availableCount ?? 0) > 0;
      }
      return true;
    });
  }, [roomTypes, numericGuests, roomFilter, availability]);

  const hotelInitial = hotel.name.trim().charAt(0).toUpperCase() || "H";
  const generalWaUrl = hotel.whatsapp
    ? buildWhatsAppLink(
        hotel.whatsapp,
        `Hola ${hotel.name}, quisiera consultar disponibilidad de habitaciones.`,
      )
    : null;

  const locationEyebrow = hotel.address
    ? hotel.address.split(",").slice(-2).join(" · ").trim().toUpperCase()
    : "RESERVA DIRECTA";

  return (
    <div className="min-h-screen bg-bg-page text-text-primary flex flex-col">
      {/* Navegación superior oscura */}
      <header className="sticky top-0 z-40 bg-[#12142b]/95 backdrop-blur-md border-b border-white/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            {hotel.logoUrl ? (
              <img
                src={hotel.logoUrl}
                alt={hotel.name}
                className="w-8 h-8 rounded-lg object-cover border border-white/15"
              />
            ) : (
              <span className="w-8 h-8 rounded-lg bg-brand-600 text-white font-black text-sm flex items-center justify-center shadow-xs">
                {hotelInitial}
              </span>
            )}
            <span className="font-bold text-sm tracking-tight text-white">
              {hotel.name}
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-slate-300">
            <a
              href="#habitaciones"
              className="hover:text-white transition-colors"
            >
              Habitaciones
            </a>
            <a
              href="#por-que-elegirnos"
              className="hover:text-white transition-colors"
            >
              Por qué elegirnos
            </a>
            <a
              href="#informacion"
              className="hover:text-white transition-colors"
            >
              Horarios y contacto
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {generalWaUrl ? (
              <a
                href={generalWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors shadow-xs"
              >
                <FiMessageCircle className="w-3.5 h-3.5" />
                <span>Escribir por WhatsApp</span>
              </a>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center px-3.5 py-1.5 rounded-full border border-white/15 text-xs font-medium text-slate-200 hover:bg-white/10 transition-colors"
              >
                Acceso personal
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Hero Editorial Oscuro */}
      <section className="bg-[#12142b] text-white pt-10 sm:pt-14 pb-20 sm:pb-24">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Columna izquierda: copy editorial */}
          <div className="lg:col-span-6 space-y-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brand-300">
              {locationEyebrow}
            </p>

            <h1 className="font-serif text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08]">
              Tu descanso,
              <br />
              tu evento,
              <br />
              tu estadía.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-md">
              {hotel.description ||
                "Habitaciones cómodas diseñadas para tu descanso. Reserva directa, sin comisiones y con confirmación inmediata."}
            </p>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs text-slate-400">
              <span>Check-in {hotel.checkInTime}</span>
              <span>Check-out {hotel.checkOutTime}</span>
              <span>Sin comisiones</span>
            </div>
          </div>

          {/* Columna derecha: marco visual principal + pill de tarifa */}
          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 w-full rounded-2xl bg-[#22254a] border border-white/10 overflow-hidden flex items-center justify-center">
              {heroImage ? (
                <img
                  src={heroImage}
                  alt={hotel.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center px-6 space-y-2">
                  <span className="inline-flex w-12 h-12 rounded-2xl bg-brand-600/25 border border-brand-400/30 text-brand-200 font-black text-xl items-center justify-center">
                    {hotelInitial}
                  </span>
                  <p className="text-xs font-medium text-slate-300/80 tracking-wide">
                    {hotel.name}
                  </p>
                </div>
              )}

              {/* Tarjeta flotante "Desde S/ XX /noche" */}
              {minNightlyPrice > 0 && (
                <div className="absolute left-5 bottom-5 bg-white text-text-primary rounded-2xl px-4 py-3 shadow-lg border border-border-default">
                  <span className="block text-[10px] font-medium text-text-tertiary">
                    Desde
                  </span>
                  <div className="flex items-baseline gap-1 mt-0.5">
                    <span className="font-mono text-xl font-black text-text-primary">
                      S/ {minNightlyPrice.toFixed(0)}
                    </span>
                    <span className="text-[11px] text-text-tertiary">
                      /noche
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Buscador Flotante Superpuesto */}
      <div className="max-w-6xl w-full mx-auto px-5 sm:px-8 -mt-10 relative z-20">
        <form
          onSubmit={handleSearch}
          noValidate
          className="bg-bg-card border border-border-default rounded-2xl shadow-lg p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 items-end"
        >
          <div className="lg:col-span-3">
            <label
              htmlFor="heroCheckIn"
              className="block text-[11px] font-semibold text-text-secondary mb-1.5"
            >
              Llegada
            </label>
            <Input
              id="heroCheckIn"
              type="date"
              min={defaultCheckIn}
              value={checkInDate}
              onChange={(e) => setCheckInDate(e.target.value)}
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="heroCheckOut"
              className="block text-[11px] font-semibold text-text-secondary mb-1.5"
            >
              Salida
            </label>
            <Input
              id="heroCheckOut"
              type="date"
              min={checkInDate}
              value={checkOutDate}
              onChange={(e) => setCheckOutDate(e.target.value)}
            />
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="heroGuests"
              className="block text-[11px] font-semibold text-text-secondary mb-1.5"
            >
              Huéspedes
            </label>
            <Select
              id="heroGuests"
              value={guests}
              onValueChange={setGuests}
              options={GUEST_FILTER_OPTIONS}
              maxVisibleItems={4}
            />
          </div>

          <div className="lg:col-span-3">
            <Button
              type="submit"
              variant="primary"
              loading={searching}
              className="w-full h-10 font-semibold"
            >
              Ver disponibilidad
            </Button>
          </div>
        </form>
      </div>

      {/* Sección: Nuestras Habitaciones */}
      <main
        id="habitaciones"
        className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-14 space-y-7"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
              Nuestras habitaciones
            </h2>
            <p className="text-xs text-text-secondary mt-1">
              Tarifas vigentes para {nights}{" "}
              {nights === 1 ? "noche" : "noches"} · {numericGuests}{" "}
              {numericGuests === 1 ? "huésped" : "huéspedes"}
              {shortRangeLabel ? ` · ${shortRangeLabel}` : ""}
            </p>
          </div>

          {/* Toggle Todas / Disponibles */}
          <div className="inline-flex items-center gap-1.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setRoomFilter("ALL")}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                roomFilter === "ALL"
                  ? "bg-[#12142b] text-white"
                  : "bg-bg-card border border-border-default text-text-secondary hover:text-text-primary"
              }`}
            >
              Todas
            </button>
            <button
              type="button"
              onClick={() => setRoomFilter("AVAILABLE")}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                roomFilter === "AVAILABLE"
                  ? "bg-[#12142b] text-white"
                  : "bg-bg-card border border-border-default text-text-secondary hover:text-text-primary"
              }`}
            >
              Disponibles
            </button>
          </div>
        </div>

        {visibleRoomTypes.length === 0 ? (
          <div className="bg-bg-card border border-border-default rounded-2xl p-10 text-center space-y-2">
            <p className="text-sm font-semibold text-text-primary">
              No hay habitaciones disponibles con los filtros seleccionados
            </p>
            <p className="text-xs text-text-secondary">
              Prueba cambiando las fechas, el número de huéspedes o selecciona
              &ldquo;Todas&rdquo;.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {visibleRoomTypes.map((rt) => {
              const avail = availability[rt.id];
              const availableCount = avail?.availableCount ?? 0;
              const isAvailable = availableCount > 0;
              const coverImage = rt.images[0] || null;
              const totalStayPrice = rt.basePrice * nights;

              const notifyWaUrl = hotel.whatsapp
                ? buildWhatsAppLink(
                    hotel.whatsapp,
                    `Hola ${hotel.name}, vi que la categoría ${rt.name} está agotada del ${shortRangeLabel}. ¿Podrían avisarme si se libera alguna habitación?`,
                  )
                : null;

              return (
                <article
                  key={rt.id}
                  className="bg-bg-card border border-border-default rounded-2xl overflow-hidden flex flex-col justify-between shadow-2xs hover:shadow-md transition-shadow"
                >
                  <div>
                    {/* Cabecera visual con badge flotante */}
                    <div className="relative h-44 w-full bg-brand-50/70 overflow-hidden">
                      {coverImage ? (
                        <img
                          src={coverImage}
                          alt={rt.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center px-4 text-center">
                          <span className="text-xs font-semibold uppercase tracking-widest text-brand-700/45">
                            {rt.name}
                          </span>
                        </div>
                      )}

                      <span
                        className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/95 backdrop-blur-xs shadow-2xs ${
                          isAvailable
                            ? "text-emerald-700"
                            : "text-rose-700"
                        }`}
                      >
                        {isAvailable
                          ? `${availableCount} ${
                              availableCount === 1
                                ? "disponible"
                                : "disponibles"
                            }`
                          : "Agotada en estas fechas"}
                      </span>
                    </div>

                    {/* Contenido de la tarjeta */}
                    <div className="p-5 space-y-3">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-serif text-lg font-bold text-text-primary leading-snug">
                          {rt.name}
                        </h3>
                        <span className="text-[11px] text-text-tertiary shrink-0">
                          Hasta {rt.maxGuests}{" "}
                          {rt.maxGuests === 1 ? "persona" : "personas"}
                        </span>
                      </div>

                      {rt.amenities.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {rt.amenities.slice(0, 4).map((amenity) => (
                            <span
                              key={amenity}
                              className="px-2 py-0.5 rounded-md bg-brand-50/60 text-brand-800 text-[11px] font-medium"
                            >
                              {amenity}
                            </span>
                          ))}
                        </div>
                      )}

                      {rt.hourlyPrice && (
                        <p className="text-[11px] text-text-secondary">
                          También por horas en recepción desde{" "}
                          <strong className="font-mono text-text-primary">
                            S/ {rt.hourlyPrice.toFixed(0)}/h
                          </strong>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Pie con precio + acción */}
                  <div className="px-5 pb-5 pt-2 flex items-end justify-between gap-3">
                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="font-mono text-xl font-black text-text-primary">
                          S/ {rt.basePrice.toFixed(0)}
                        </span>
                        <span className="text-[11px] text-text-tertiary">
                          /noche
                        </span>
                      </div>
                      <span className="block text-[11px] text-text-tertiary mt-0.5">
                        {isAvailable
                          ? `Total ${nights} ${nights === 1 ? "noche" : "noches"}: S/ ${totalStayPrice.toFixed(0)}`
                          : "Prueba otras fechas"}
                      </span>
                    </div>

                    {isAvailable ? (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setSelectedRoomType(rt)}
                        className="px-4"
                      >
                        Reservar
                      </Button>
                    ) : notifyWaUrl ? (
                      <a
                        href={notifyWaUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center px-3.5 py-2 rounded-xl border border-brand-300 text-brand-700 hover:bg-brand-50 text-xs font-semibold transition-colors"
                      >
                        Avísame
                      </a>
                    ) : (
                      <Button variant="secondary" size="sm" disabled>
                        Agotada
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>

      {/* Banda: Por qué elegirnos */}
      <section
        id="por-que-elegirnos"
        className="bg-bg-card border-y border-border-default"
      >
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-1.5">
            <h3 className="font-serif text-base font-bold text-text-primary">
              Sin comisiones
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Reservando directo pagas la tarifa real, sin intermediarios ni
              recargos ocultos.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-serif text-base font-bold text-text-primary">
              Confirmación inmediata
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Ves la disponibilidad en tiempo real y registras tu estadía en
              minutos.
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-serif text-base font-bold text-text-primary">
              Por noche o por horas
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              {minHourlyPrice
                ? `Estadías por horas disponibles en recepción desde S/ ${minHourlyPrice.toFixed(0)}.`
                : "Modalidades flexibles según el tiempo de tu estadía."}
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-serif text-base font-bold text-text-primary">
              Eventos y celebraciones
            </h3>
            <p className="text-xs text-text-secondary leading-relaxed">
              Consúltanos por WhatsApp para reservas grupales, decoración y
              fechas especiales.
            </p>
          </div>
        </div>
      </section>

      {/* Sección: Horarios y contacto + Mapa */}
      <section id="informacion" className="bg-bg-page">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-6">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-text-primary">
              Horarios y contacto
            </h2>

            <div className="divide-y divide-border-default border-t border-b border-border-default text-xs sm:text-sm">
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-text-secondary">Check-in</span>
                <span className="font-mono font-bold text-text-primary">
                  {hotel.checkInTime}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-text-secondary">Check-out</span>
                <span className="font-mono font-bold text-text-primary">
                  {hotel.checkOutTime}
                </span>
              </div>
              <div className="py-3 flex items-center justify-between gap-4">
                <span className="text-text-secondary">Recepción</span>
                <span className="font-semibold text-text-primary">
                  24 horas
                </span>
              </div>
              {hotel.phone && (
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-text-secondary">Teléfono</span>
                  <span className="font-mono font-semibold text-text-primary">
                    {hotel.phone}
                  </span>
                </div>
              )}
              {hotel.email && (
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-text-secondary">Correo</span>
                  <span className="font-medium text-text-primary">
                    {hotel.email}
                  </span>
                </div>
              )}
              {hotel.address && (
                <div className="py-3 flex items-center justify-between gap-4">
                  <span className="text-text-secondary">Dirección</span>
                  <span className="font-semibold text-text-primary text-right">
                    {hotel.address}
                  </span>
                </div>
              )}
            </div>

            {generalWaUrl && (
              <div>
                <a
                  href={generalWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  <FiMessageCircle className="w-4 h-4" />
                  <span>Escribir por WhatsApp</span>
                </a>
              </div>
            )}
          </div>

          <div className="lg:col-span-6">
            <div className="h-64 sm:h-72 w-full rounded-2xl bg-brand-50/70 border border-border-default overflow-hidden">
              {hotel.address ? (
                <iframe
                  title={`Ubicación de ${hotel.name}`}
                  src={`https://www.google.com/maps?q=${encodeURIComponent(hotel.address)}&output=embed`}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-text-tertiary">
                  Ubicación no configurada
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer oscuro minimalista */}
      <footer className="bg-[#12142b] text-slate-400">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
          <span>
            © {new Date().getFullYear()} {hotel.name}
            {hotel.address ? ` · ${hotel.address}` : ""}
            {hotel.ruc ? ` · RUC ${hotel.ruc}` : ""}
          </span>
          <Link
            href="/login"
            className="text-slate-400 hover:text-white transition-colors"
          >
            Acceso personal
          </Link>
        </div>
      </footer>

      {/* Modal de Reserva Online */}
      <PublicBookingModal
        isOpen={Boolean(selectedRoomType)}
        onClose={() => setSelectedRoomType(null)}
        roomType={selectedRoomType}
        hotel={hotel}
        initialCheckIn={checkInDate}
        initialCheckOut={checkOutDate}
        initialGuests={numericGuests}
        onBooked={refreshAvailability}
      />
    </div>
  );
}
