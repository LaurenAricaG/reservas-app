import { cn } from "@/utils/cn.utils";

function Bone({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "animate-pulse rounded-lg bg-border-default/60",
        className,
      )}
    />
  );
}

function HeaderSkeleton({ hasAction = true }: { hasAction?: boolean }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="space-y-2">
        <Bone className="h-3 w-28" />
        <Bone className="h-7 w-52 sm:w-64" />
        <Bone className="h-3.5 w-64 sm:w-96 max-w-full" />
      </div>
      {hasAction && <Bone className="h-10 w-36 rounded-xl shrink-0" />}
    </div>
  );
}

interface TablePageSkeletonProps {
  hasKpis?: boolean;
  kpiCount?: number;
  filterCount?: number;
  rows?: number;
  hasActionButton?: boolean;
}

/**
 * Skeleton responsivo para módulos con tabla (desktop: filas de tabla; mobile: tarjetas compactas).
 */
export function TablePageSkeleton({
  hasKpis = false,
  kpiCount = 4,
  filterCount = 2,
  rows = 6,
  hasActionButton = true,
}: TablePageSkeletonProps) {
  return (
    <div className="space-y-4 sm:space-y-5" aria-busy="true" aria-label="Cargando contenido">
      <HeaderSkeleton hasAction={hasActionButton} />

      {/* KPIs opcionales */}
      {hasKpis && (
        <div
          className={cn(
            "grid gap-3 sm:gap-4",
            kpiCount === 3
              ? "grid-cols-1 sm:grid-cols-3"
              : "grid-cols-2 lg:grid-cols-4",
          )}
        >
          {Array.from({ length: kpiCount }).map((_, idx) => (
            <div
              key={idx}
              className="bg-bg-card border border-border-default rounded-2xl p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <Bone className="h-3 w-20" />
                <Bone className="h-7 w-7 rounded-lg" />
              </div>
              <Bone className="h-6 w-24" />
              <Bone className="h-2.5 w-28" />
            </div>
          ))}
        </div>
      )}

      {/* Tarjeta principal con filtros y tabla */}
      <div className="bg-bg-card border border-border-default rounded-2xl shadow-xs overflow-hidden">
        {/* Barra de filtros */}
        <div className="p-4 sm:px-6 border-b border-border-soft flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <Bone className="h-10 w-full sm:w-72 rounded-xl" />
            {Array.from({ length: Math.max(0, filterCount - 1) }).map((_, i) => (
              <Bone key={i} className="h-10 w-full sm:w-44 rounded-xl" />
            ))}
          </div>
          <Bone className="h-4 w-32 self-end lg:self-auto" />
        </div>

        {/* Vista Desktop: filas tipo tabla */}
        <div className="hidden md:block">
          <div className="px-6 py-3 bg-bg-surface/60 border-b border-border-soft grid grid-cols-12 gap-4">
            <Bone className="h-3 col-span-1" />
            <Bone className="h-3 col-span-3" />
            <Bone className="h-3 col-span-3" />
            <Bone className="h-3 col-span-2" />
            <Bone className="h-3 col-span-2" />
            <Bone className="h-3 col-span-1" />
          </div>
          <div className="divide-y divide-border-soft">
            {Array.from({ length: rows }).map((_, rowIdx) => (
              <div
                key={rowIdx}
                className="px-6 py-4 grid grid-cols-12 items-center gap-4"
              >
                <Bone className="h-4 w-6 col-span-1" />
                <div className="col-span-3 space-y-1.5">
                  <Bone className="h-4 w-3/4" />
                  <Bone className="h-3 w-1/2" />
                </div>
                <div className="col-span-3 space-y-1.5">
                  <Bone className="h-4 w-2/3" />
                  <Bone className="h-3 w-1/3" />
                </div>
                <Bone className="h-6 w-20 rounded-full col-span-2" />
                <Bone className="h-6 w-20 rounded-full col-span-2" />
                <div className="col-span-1 flex justify-end gap-1.5">
                  <Bone className="h-8 w-8 rounded-lg" />
                  <Bone className="h-8 w-8 rounded-lg" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Vista Mobile: tarjetas apiladas */}
        <div className="md:hidden divide-y divide-border-soft">
          {Array.from({ length: Math.min(rows, 5) }).map((_, idx) => (
            <div key={idx} className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <Bone className="h-4 w-3/4" />
                  <Bone className="h-3 w-1/2" />
                </div>
                <Bone className="h-6 w-20 rounded-full shrink-0" />
              </div>
              <div className="flex items-center justify-between pt-1">
                <Bone className="h-3.5 w-28" />
                <div className="flex gap-1.5">
                  <Bone className="h-8 w-8 rounded-lg" />
                  <Bone className="h-8 w-8 rounded-lg" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Paginación */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-border-soft flex items-center justify-between">
          <Bone className="h-3.5 w-36" />
          <div className="flex gap-1.5">
            <Bone className="h-8 w-8 rounded-lg" />
            <Bone className="h-8 w-8 rounded-lg" />
            <Bone className="h-8 w-8 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton responsivo para el Rack de Habitaciones (/admin).
 */
export function RackPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando Rack de Habitaciones">
      <HeaderSkeleton hasAction />

      {/* 4 KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-bg-card border border-border-default rounded-2xl p-4 sm:p-5 space-y-3"
          >
            <Bone className="h-3 w-24" />
            <div className="flex items-baseline justify-between">
              <Bone className="h-8 w-14" />
              <Bone className="h-6 w-20 rounded-full" />
            </div>
          </div>
        ))}
      </div>

      {/* Barra de filtros */}
      <div className="bg-bg-card border border-border-default rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <Bone className="h-10 w-full sm:w-64 rounded-xl" />
          <Bone className="h-10 w-full sm:w-48 rounded-xl" />
          <Bone className="h-10 w-full sm:w-44 rounded-xl" />
        </div>
        <Bone className="h-4 w-36" />
      </div>

      {/* 2 pisos con tarjetas de habitaciones */}
      {[0, 1].map((floorIdx) => (
        <div key={floorIdx} className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Bone className="h-7 w-7 rounded-lg" />
              <Bone className="h-4 w-24" />
              <Bone className="h-5 w-16 rounded-md" />
            </div>
            <Bone className="h-3.5 w-20" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, cardIdx) => (
              <div
                key={cardIdx}
                className="bg-bg-card border border-border-default rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1.5">
                    <Bone className="h-6 w-20" />
                    <Bone className="h-3 w-28" />
                  </div>
                  <Bone className="h-6 w-24 rounded-full" />
                </div>
                <div className="space-y-1.5 pt-1">
                  <Bone className="h-3.5 w-3/4" />
                  <Bone className="h-3 w-1/2" />
                </div>
                <div className="pt-2.5 border-t border-border-soft flex items-center justify-between">
                  <Bone className="h-3.5 w-16" />
                  <Bone className="h-3.5 w-20" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * Skeleton responsivo para Configuración del Hotel (/admin/configuracion).
 */
export function ConfigPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando configuración">
      <HeaderSkeleton hasAction />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-bg-card border border-border-default rounded-2xl p-5 sm:p-6 space-y-5">
          <Bone className="h-5 w-44" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <Bone className="h-3 w-28" />
                <Bone className="h-10 w-full rounded-xl" />
              </div>
            ))}
          </div>
          <div className="space-y-1.5">
            <Bone className="h-3 w-36" />
            <Bone className="h-20 w-full rounded-xl" />
          </div>
        </div>

        <div className="bg-bg-card border border-border-default rounded-2xl p-5 sm:p-6 space-y-4 h-fit">
          <Bone className="h-5 w-40" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="p-3.5 rounded-xl bg-bg-surface border border-border-soft flex items-center justify-between"
            >
              <div className="space-y-1.5">
                <Bone className="h-4 w-20" />
                <Bone className="h-3 w-28" />
              </div>
              <Bone className="h-6 w-16 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton responsivo para Reportes & Cierre (/admin/reportes).
 */
export function ReportsPageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Cargando reportes">
      <HeaderSkeleton hasAction />

      {/* Barra de rango de fechas */}
      <div className="bg-bg-card border border-border-default rounded-2xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Bone key={i} className="h-8 w-24 rounded-lg" />
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Bone className="h-9 w-36 rounded-xl" />
          <Bone className="h-9 w-36 rounded-xl" />
          <Bone className="h-9 w-24 rounded-xl" />
        </div>
      </div>

      {/* 4 KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-bg-card border border-border-default rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <Bone className="h-3 w-28" />
              <Bone className="h-8 w-8 rounded-xl" />
            </div>
            <Bone className="h-7 w-28" />
            <Bone className="h-3 w-36" />
          </div>
        ))}
      </div>

      {/* 2 columnas de gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[0, 1].map((idx) => (
          <div
            key={idx}
            className="bg-bg-card border border-border-default rounded-2xl p-5 space-y-4"
          >
            <Bone className="h-5 w-48" />
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, row) => (
                <div key={row} className="space-y-1.5">
                  <div className="flex justify-between">
                    <Bone className="h-3 w-24" />
                    <Bone className="h-3 w-20" />
                  </div>
                  <Bone className="h-2.5 w-full rounded-full" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Skeleton para la vista imprimible de comprobante (/comprobante/[id]).
 */
export function ReceiptPageSkeleton() {
  return (
    <div
      className="min-h-screen bg-slate-100 py-6 px-4 space-y-5"
      aria-busy="true"
      aria-label="Cargando comprobante"
    >
      <div className="max-w-3xl mx-auto bg-white border border-slate-200 rounded-2xl p-3 flex items-center justify-between gap-3">
        <Bone className="h-4 w-44" />
        <div className="flex gap-2">
          <Bone className="h-8 w-28 rounded-xl" />
          <Bone className="h-8 w-24 rounded-xl" />
        </div>
      </div>

      <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col items-center space-y-2 pb-4 border-b border-dashed border-slate-300">
          <Bone className="h-5 w-40" />
          <Bone className="h-3 w-28" />
          <Bone className="h-3 w-48" />
        </div>
        <div className="space-y-2 pb-4 border-b border-dashed border-slate-300">
          <Bone className="h-3.5 w-3/4" />
          <Bone className="h-3.5 w-2/3" />
          <Bone className="h-3.5 w-1/2" />
        </div>
        <div className="space-y-2.5">
          <div className="flex justify-between">
            <Bone className="h-4 w-40" />
            <Bone className="h-4 w-16" />
          </div>
          <div className="flex justify-between">
            <Bone className="h-4 w-32" />
            <Bone className="h-4 w-16" />
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton responsivo para el Portal Web Público (/).
 */
export function PublicPortalSkeleton() {
  return (
    <div className="min-h-screen bg-bg-page flex flex-col" aria-busy="true" aria-label="Cargando portal">
      {/* Header oscuro */}
      <div className="bg-[#12142b] border-b border-white/10">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/15 animate-pulse" />
            <div className="h-4 w-28 rounded bg-white/15 animate-pulse" />
          </div>
          <div className="hidden md:flex gap-6">
            <div className="h-3 w-20 rounded bg-white/10 animate-pulse" />
            <div className="h-3 w-24 rounded bg-white/10 animate-pulse" />
            <div className="h-3 w-28 rounded bg-white/10 animate-pulse" />
          </div>
          <div className="h-9 w-36 rounded-full bg-white/15 animate-pulse" />
        </div>
      </div>

      {/* Hero oscuro */}
      <div className="bg-[#12142b] pt-10 sm:pt-14 pb-20 sm:pb-24">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div className="h-3 w-36 rounded bg-white/15 animate-pulse" />
            <div className="h-10 w-72 sm:w-96 rounded-xl bg-white/15 animate-pulse" />
            <div className="h-10 w-60 sm:w-80 rounded-xl bg-white/15 animate-pulse" />
            <div className="h-4 w-full max-w-md rounded bg-white/10 animate-pulse" />
          </div>
          <div className="lg:col-span-6">
            <div className="h-64 sm:h-80 w-full rounded-2xl bg-white/10 animate-pulse" />
          </div>
        </div>
      </div>

      {/* Buscador flotante */}
      <div className="max-w-6xl w-full mx-auto px-5 sm:px-8 -mt-10">
        <div className="bg-bg-card border border-border-default rounded-2xl shadow-lg p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Bone key={i} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      </div>

      {/* Grid de habitaciones */}
      <div className="max-w-6xl w-full mx-auto px-5 sm:px-8 py-14 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-2">
            <Bone className="h-7 w-56" />
            <Bone className="h-3.5 w-72 max-w-full" />
          </div>
          <div className="flex gap-2">
            <Bone className="h-8 w-20 rounded-full" />
            <Bone className="h-8 w-24 rounded-full" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="bg-bg-card border border-border-default rounded-2xl overflow-hidden"
            >
              <Bone className="h-44 w-full rounded-none" />
              <div className="p-5 space-y-3">
                <div className="flex justify-between">
                  <Bone className="h-5 w-32" />
                  <Bone className="h-3.5 w-20" />
                </div>
                <div className="flex gap-2">
                  <Bone className="h-5 w-16 rounded-md" />
                  <Bone className="h-5 w-20 rounded-md" />
                </div>
                <div className="pt-3 flex items-center justify-between">
                  <Bone className="h-6 w-20" />
                  <Bone className="h-9 w-24 rounded-xl" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Skeleton responsivo para la pantalla de inicio de sesión (/login).
 */
export function LoginPageSkeleton() {
  return (
    <div
      className="min-h-screen bg-bg-body flex items-center justify-center p-4"
      aria-busy="true"
      aria-label="Cargando inicio de sesión"
    >
      <div className="w-full max-w-md bg-bg-card border border-border-default rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-col items-center gap-3">
          <Bone className="w-12 h-12 rounded-2xl" />
          <Bone className="h-6 w-40" />
          <Bone className="h-3.5 w-56" />
        </div>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Bone className="h-3 w-28" />
            <Bone className="h-11 w-full rounded-xl" />
          </div>
          <div className="space-y-1.5">
            <Bone className="h-3 w-24" />
            <Bone className="h-11 w-full rounded-xl" />
          </div>
          <Bone className="h-11 w-full rounded-xl mt-2" />
        </div>
      </div>
    </div>
  );
}
