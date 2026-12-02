"use client";

import { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import {
  FiDollarSign,
  FiTrendingUp,
  FiCalendar,
  FiShoppingBag,
  FiDownload,
  FiCreditCard,
  FiFileText,
  FiLayers,
  FiBarChart2,
  FiFilter,
} from "react-icons/fi";
import PageHeader from "@/components/ui/PageHeader";
import {
  Badge,
  Button,
  Card,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import type { ReportsData } from "@/types/reports";

interface ReportsDashboardProps {
  data: ReportsData;
}

const METHOD_BAR_COLORS: Record<string, string> = {
  CASH: "bg-emerald-500",
  YAPE: "bg-purple-500",
  PLIN: "bg-sky-500",
  CARD: "bg-indigo-500",
  TRANSFER: "bg-amber-500",
};

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default function ReportsDashboard({ data }: ReportsDashboardProps) {
  const router = useRouter();
  const pathname = usePathname();

  const [fromInput, setFromInput] = useState(data.fromDate);
  const [toInput, setToInput] = useState(data.toDate);

  const applyPreset = (preset: string) => {
    router.push(`${pathname}?preset=${preset}`);
  };

  const handleApplyCustomRange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromInput || !toInput) {
      toast.error("Selecciona ambas fechas para filtrar.");
      return;
    }
    if (fromInput > toInput) {
      toast.error("La fecha inicial no puede ser mayor a la fecha final.");
      return;
    }
    router.push(`${pathname}?from=${fromInput}&to=${toInput}&preset=custom`);
  };

  const handleExportCsv = () => {
    const lines: string[] = [];
    lines.push(`Reporte Hotel Party PMS,${data.fromDate} al ${data.toDate}`);
    lines.push("");
    lines.push("RESUMEN GENERAL");
    lines.push(`Ingresos Totales (S/),${data.kpis.totalRevenue.toFixed(2)}`);
    lines.push(`Total de Pagos,${data.kpis.paymentsCount}`);
    lines.push(`Ticket Promedio (S/),${data.kpis.averageTicket.toFixed(2)}`);
    lines.push(`Estadias,${data.kpis.staysCount}`);
    lines.push(`Reservas,${data.kpis.bookingsCount}`);
    lines.push(`Consumos Extras (S/),${data.kpis.extrasRevenue.toFixed(2)}`);
    lines.push("");
    lines.push("INGRESOS POR METODO DE PAGO");
    lines.push("Metodo,Cantidad,Monto (S/),Porcentaje");
    for (const m of data.byPaymentMethod) {
      lines.push(`${m.label},${m.count},${m.amount.toFixed(2)},${m.percentage}%`);
    }
    lines.push("");
    lines.push("TURNOS DE CAJA");
    lines.push("Turno,Responsable,Estado,Inicial,Recaudado,Esperado,Contado,Diferencia");
    for (const s of data.shifts) {
      lines.push(
        `#${s.id},"${s.userName}",${s.status === "OPEN" ? "Abierto" : "Cerrado"},${s.initialCash.toFixed(2)},${s.totalCollected.toFixed(2)},${s.expectedCash.toFixed(2)},${s.actualCash !== null ? s.actualCash.toFixed(2) : ""},${s.difference !== null ? s.difference.toFixed(2) : ""}`,
      );
    }

    const blob = new Blob(["\uFEFF" + lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `reporte-hotel-${data.fromDate}-a-${data.toDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Reporte exportado en CSV.");
  };

  const maxDailyAmount = Math.max(
    1,
    ...data.dailyRevenue.map((d) => d.amount),
  );

  const presets = [
    { id: "today", label: "Hoy" },
    { id: "7d", label: "Últimos 7 días" },
    { id: "30d", label: "Últimos 30 días" },
    { id: "month", label: "Este mes" },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Reportes & Cierre"
        subtitle="Resumen financiero por método de pago, ocupación, consumos y control de cierres de caja."
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Reportes & Cierre" },
        ]}
        action={
          <Button variant="secondary" size="sm" onClick={handleExportCsv}>
            <FiDownload className="w-4 h-4" />
            <span>Exportar CSV</span>
          </Button>
        }
      />

      {/* Barra de Rango de Fechas */}
      <div className="bg-bg-card border border-border-default rounded-2xl p-4 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 bg-bg-surface p-1 rounded-xl border border-border-default self-start">
          {presets.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                data.preset === p.id
                  ? "bg-brand-600 text-white shadow-2xs"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <form
          onSubmit={handleApplyCustomRange}
          noValidate
          className="flex flex-wrap items-center gap-2"
        >
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <span className="font-medium">Desde:</span>
            <Input
              type="date"
              value={fromInput}
              onChange={(e) => setFromInput(e.target.value)}
              className="w-38 text-xs"
            />
          </div>
          <div className="flex items-center gap-1.5 text-xs text-text-secondary">
            <span className="font-medium">Hasta:</span>
            <Input
              type="date"
              value={toInput}
              onChange={(e) => setToInput(e.target.value)}
              className="w-38 text-xs"
            />
          </div>
          <Button type="submit" variant="primary" size="sm">
            <FiFilter className="w-3.5 h-3.5" />
            <span>Filtrar</span>
          </Button>
        </form>
      </div>

      {/* 4 KPIs Principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Ingresos del Periodo
            </span>
            <span className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
              <FiDollarSign className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-text-primary mt-2">
            S/ {data.kpis.totalRevenue.toFixed(2)}
          </p>
          <p className="text-[11px] text-text-tertiary mt-1">
            {data.kpis.paymentsCount} pagos · Prom. S/{" "}
            {data.kpis.averageTicket.toFixed(2)}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Ocupación Actual
            </span>
            <span className="w-8 h-8 rounded-xl bg-brand-50 border border-brand-200 text-brand-700 flex items-center justify-center">
              <FiTrendingUp className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-text-primary mt-2">
            {data.kpis.currentOccupancyRate}%
          </p>
          <p className="text-[11px] text-text-tertiary mt-1">
            {data.kpis.occupiedRooms} de {data.kpis.totalRooms} habitaciones
            operativas
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Estadías y Reservas
            </span>
            <span className="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
              <FiCalendar className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black text-text-primary mt-2">
            {data.kpis.staysCount}{" "}
            <span className="text-sm font-semibold text-text-secondary">
              estadías
            </span>
          </p>
          <p className="text-[11px] text-text-tertiary mt-1">
            {data.kpis.bookingsCount} reservas ({data.kpis.webBookingsCount} web
            · {data.kpis.cancelledBookingsCount} canc.)
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-text-secondary uppercase tracking-wider">
              Consumos Frigobar
            </span>
            <span className="w-8 h-8 rounded-xl bg-purple-50 border border-purple-200 text-purple-700 flex items-center justify-center">
              <FiShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-text-primary mt-2">
            S/ {data.kpis.extrasRevenue.toFixed(2)}
          </p>
          <p className="text-[11px] text-text-tertiary mt-1">
            Dif. arqueos:{" "}
            <strong
              className={
                data.kpis.totalShiftDifference === 0
                  ? "text-emerald-700"
                  : data.kpis.totalShiftDifference > 0
                    ? "text-sky-700"
                    : "text-rose-700"
              }
            >
              {data.kpis.totalShiftDifference >= 0 ? "+" : ""}S/{" "}
              {data.kpis.totalShiftDifference.toFixed(2)}
            </strong>
          </p>
        </Card>
      </div>

      {/* Gráficos principales: Métodos de Pago + Ingresos Diarios */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Desglose por Método de Pago y Comprobante */}
        <Card className="p-5 space-y-5">
          <div className="flex items-center justify-between border-b border-border-soft pb-3">
            <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <FiCreditCard className="w-4 h-4 text-brand-600" />
              <span>Ingresos por Método de Pago</span>
            </h3>
            <span className="text-xs font-mono font-bold text-text-secondary">
              S/ {data.kpis.totalRevenue.toFixed(2)}
            </span>
          </div>

          <div className="space-y-3">
            {data.byPaymentMethod.map((item) => (
              <div key={item.method} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-text-primary">
                    {item.label}{" "}
                    <span className="text-text-tertiary font-normal">
                      ({item.count})
                    </span>
                  </span>
                  <span className="font-mono font-bold text-text-primary">
                    S/ {item.amount.toFixed(2)}{" "}
                    <span className="text-[11px] text-text-tertiary font-normal">
                      ({item.percentage}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-bg-surface overflow-hidden border border-border-soft">
                  <div
                    className={`h-full rounded-full transition-all ${
                      METHOD_BAR_COLORS[item.method] || "bg-brand-600"
                    }`}
                    style={{ width: `${Math.min(100, item.percentage)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Resumen por Comprobante */}
          <div className="pt-3 border-t border-border-soft">
            <h4 className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-2.5 flex items-center gap-1.5">
              <FiFileText className="w-3.5 h-3.5 text-brand-600" />
              <span>Por Tipo de Comprobante</span>
            </h4>
            <div className="grid grid-cols-3 gap-2.5">
              {data.byReceiptType.map((rec) => (
                <div
                  key={rec.receiptType}
                  className="p-2.5 rounded-xl bg-bg-surface border border-border-default text-center"
                >
                  <span className="text-[10px] font-bold uppercase text-text-tertiary block truncate">
                    {rec.label}
                  </span>
                  <span className="font-mono font-bold text-xs text-text-primary block mt-0.5">
                    S/ {rec.amount.toFixed(2)}
                  </span>
                  <span className="text-[10px] text-text-tertiary">
                    {rec.count} emit.
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Evolución Diaria de Ingresos */}
        <Card className="p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-border-soft pb-3">
            <h3 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <FiBarChart2 className="w-4 h-4 text-brand-600" />
              <span>Ingresos Diarios</span>
            </h3>
            <span className="text-xs text-text-tertiary">
              {data.dailyRevenue.length} día(s) con movimiento
            </span>
          </div>

          {data.dailyRevenue.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12 text-xs text-text-tertiary">
              No se registraron cobros en el periodo seleccionado.
            </div>
          ) : (
            <div className="space-y-2.5 flex-1">
              {data.dailyRevenue.map((day) => {
                const widthPct = Math.max(
                  4,
                  Math.round((Math.max(0, day.amount) / maxDailyAmount) * 100),
                );
                return (
                  <div
                    key={day.dateKey}
                    className="grid grid-cols-12 items-center gap-2 text-xs"
                  >
                    <span className="col-span-3 sm:col-span-2 font-medium text-text-secondary truncate">
                      {day.label}
                    </span>
                    <div className="col-span-5 sm:col-span-7 h-6 rounded-lg bg-bg-surface border border-border-soft overflow-hidden flex items-center">
                      <div
                        className="h-full bg-brand-600/85 rounded-r-md transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="col-span-4 sm:col-span-3 text-right font-mono font-bold text-text-primary">
                      S/ {day.amount.toFixed(2)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Rendimiento por Tipo de Habitación + Top Productos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 border-b border-border-soft pb-3">
            <FiLayers className="w-4 h-4 text-brand-600" />
            <span>Facturación por Tipo de Habitación</span>
          </h3>

          {data.byRoomType.length === 0 ? (
            <p className="text-xs text-text-tertiary py-6 text-center">
              Sin estadías registradas en este periodo.
            </p>
          ) : (
            <div className="space-y-3">
              {data.byRoomType.map((rt) => (
                <div
                  key={rt.roomTypeName}
                  className="flex items-center justify-between p-3 rounded-xl bg-bg-surface border border-border-soft text-xs"
                >
                  <div>
                    <p className="font-bold text-text-primary">
                      {rt.roomTypeName}
                    </p>
                    <p className="text-[11px] text-text-tertiary">
                      {rt.staysCount}{" "}
                      {rt.staysCount === 1 ? "estadía" : "estadías"} ·{" "}
                      {rt.percentage}% del total
                    </p>
                  </div>
                  <span className="font-mono font-bold text-sm text-brand-700">
                    S/ {rt.revenue.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-bold text-text-primary flex items-center gap-2 border-b border-border-soft pb-3">
            <FiShoppingBag className="w-4 h-4 text-brand-600" />
            <span>Top Productos y Consumos Extras</span>
          </h3>

          {data.topProducts.length === 0 ? (
            <p className="text-xs text-text-tertiary py-6 text-center">
              Sin consumos extras registrados en este periodo.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.topProducts.map((prod, idx) => (
                <div
                  key={prod.name}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-bg-surface border border-border-soft text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-brand-50 text-brand-700 font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold text-text-primary truncate">
                        {prod.name}
                      </p>
                      <p className="text-[11px] text-text-tertiary">
                        {prod.quantity} unid. vendidas
                      </p>
                    </div>
                  </div>
                  <span className="font-mono font-bold text-text-primary shrink-0">
                    S/ {prod.revenue.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Tabla de Cierres de Turno de Caja */}
      <div className="bg-bg-card border border-border-default rounded-2xl shadow-xs">
        <div className="px-6 py-4 border-b border-border-soft flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              Historial y Arqueo de Turnos de Caja
            </h3>
            <p className="text-xs text-text-secondary">
              Control de efectivo esperado vs. contado en los turnos del periodo.
            </p>
          </div>
          <span className="text-xs font-medium text-text-tertiary">
            {data.shifts.length} turno(s)
          </span>
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="text-center w-20">Turno</TableHead>
              <TableHead className="text-left">Responsable</TableHead>
              <TableHead className="text-left">Apertura / Cierre</TableHead>
              <TableHead className="text-right">Recaudado</TableHead>
              <TableHead className="text-right">Esperado</TableHead>
              <TableHead className="text-right">Contado</TableHead>
              <TableHead className="text-right">Diferencia</TableHead>
              <TableHead className="text-center">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.shifts.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={8}
                  className="text-center py-10 text-text-tertiary text-xs"
                >
                  No se registraron turnos de caja en este periodo.
                </TableCell>
              </TableRow>
            ) : (
              data.shifts.map((shift) => (
                <TableRow key={shift.id}>
                  <TableCell className="text-center font-mono text-xs font-bold text-text-primary">
                    #{shift.id}
                  </TableCell>
                  <TableCell>
                    <div className="font-semibold text-xs text-text-primary">
                      {shift.userName}
                    </div>
                    <div className="text-[11px] font-mono text-text-tertiary">
                      @{shift.userUsername} · {shift.paymentsCount} pagos
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-text-secondary">
                    <div>{formatDateTime(shift.openedAt)}</div>
                    <div className="text-[11px] text-text-tertiary">
                      {shift.closedAt
                        ? `Cierre: ${formatDateTime(shift.closedAt)}`
                        : "En curso"}
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-bold text-text-primary">
                    S/ {shift.totalCollected.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-text-secondary">
                    S/ {shift.expectedCash.toFixed(2)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-text-primary">
                    {shift.actualCash !== null
                      ? `S/ ${shift.actualCash.toFixed(2)}`
                      : "—"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-bold">
                    {shift.difference === null ? (
                      <span className="text-text-tertiary">—</span>
                    ) : shift.difference === 0 ? (
                      <span className="text-emerald-700">S/ 0.00</span>
                    ) : shift.difference > 0 ? (
                      <span className="text-sky-700">
                        +S/ {shift.difference.toFixed(2)}
                      </span>
                    ) : (
                      <span className="text-rose-700">
                        -S/ {Math.abs(shift.difference).toFixed(2)}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge
                      variant={
                        shift.status === "OPEN" ? "available" : "neutral"
                      }
                    >
                      {shift.status === "OPEN" ? "● Abierto" : "● Cerrado"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
