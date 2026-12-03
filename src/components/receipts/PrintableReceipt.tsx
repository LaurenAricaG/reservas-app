"use client";

import { useState } from "react";
import { FiPrinter, FiFileText, FiX } from "react-icons/fi";
import { Button } from "@/components/ui";

export interface PrintableReceiptData {
  id: number;
  amount: number;
  method: string;
  receiptType: "TICKET" | "BOLETA" | "FACTURA";
  receiptNumber: string | null;
  reference: string | null;
  notes: string | null;
  createdAt: string;
  cashierName: string | null;
  hotel: {
    name: string;
    ruc: string | null;
    address: string | null;
    phone: string | null;
    email: string | null;
  };
  client: {
    fullName: string;
    documentType: string;
    documentNumber: string;
    businessName: string | null;
    fiscalAddress: string | null;
  } | null;
  context: {
    kind: "STAY" | "BOOKING" | "OTHER";
    code: string | null;
    roomNumber: string | null;
    roomTypeName: string | null;
    startDate: string | null;
    endDate: string | null;
    totalContextAmount: number | null;
    paidContextAmount: number | null;
    pendingBalance: number | null;
    roomCost: number | null;
    discount: number | null;
    extraCharges: Array<{
      concept: string;
      quantity: number;
      unitPrice: number;
      totalPrice: number;
    }>;
  };
}

const METHOD_LABELS: Record<string, string> = {
  CASH: "Efectivo",
  YAPE: "Yape",
  PLIN: "Plin",
  CARD: "Tarjeta",
  TRANSFER: "Transferencia",
};

const DOC_TYPE_LABELS: Record<string, string> = {
  DNI: "DNI",
  RUC: "RUC",
  PASSPORT: "Pasaporte",
  FOREIGNER_CARD: "C.E.",
  OTHER: "Doc.",
};

function roundMoney(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

function formatShortDate(iso: string): string {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(iso));
}

export default function PrintableReceipt({
  data,
}: {
  data: PrintableReceiptData;
}) {
  const [format, setFormat] = useState<"TICKET" | "A4">(
    data.receiptType === "FACTURA" ? "A4" : "TICKET",
  );

  const isRefund = data.amount < 0;
  const absAmount = Math.abs(data.amount);
  const isFormalTaxReceipt =
    !isRefund &&
    (data.receiptType === "BOLETA" || data.receiptType === "FACTURA");

  // En Boleta/Factura de una estadía, el comprobante formal se emite por el MONTO TOTAL de la estadía
  // (alojamiento + consumos - descuento), mientras que en caja solo ingresó la diferencia cobrada en Check-Out.
  const isFullStayFormalReceipt =
    isFormalTaxReceipt &&
    data.context.kind === "STAY" &&
    data.context.totalContextAmount !== null &&
    data.context.totalContextAmount > 0;

  const receiptTotal = isFullStayFormalReceipt
    ? data.context.totalContextAmount!
    : absAmount;

  const previousPaymentsAmount = isFullStayFormalReceipt
    ? roundMoney(Math.max(0, receiptTotal - absAmount))
    : 0;

  const opGravada = isFormalTaxReceipt
    ? roundMoney(receiptTotal / 1.18)
    : receiptTotal;
  const igvAmount = isFormalTaxReceipt
    ? roundMoney(receiptTotal - opGravada)
    : 0;

  const documentTitle = isRefund
    ? "CONSTANCIA DE DEVOLUCIÓN"
    : data.receiptType === "FACTURA"
      ? "FACTURA"
      : data.receiptType === "BOLETA"
        ? "BOLETA DE VENTA"
        : data.context.kind === "BOOKING"
          ? "CONSTANCIA DE ADELANTO"
          : "CONSTANCIA DE PAGO";

  const isTicketLayout = format === "TICKET";

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white py-6 px-4 print:p-0">
      {/* Barra superior de control (oculta al imprimir) */}
      <div className="max-w-3xl mx-auto mb-5 bg-white border border-slate-200 rounded-2xl p-3 shadow-xs flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <FiFileText className="w-4 h-4 text-brand-600" />
          <span className="text-xs font-bold text-slate-800">
            {documentTitle} {data.receiptNumber ? `· ${data.receiptNumber}` : ""}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Selector 80mm / A4 */}
          <div className="inline-flex items-center bg-slate-100 rounded-xl p-1 text-xs">
            <button
              type="button"
              onClick={() => setFormat("TICKET")}
              className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                isTicketLayout
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Ticket 80mm
            </button>
            <button
              type="button"
              onClick={() => setFormat("A4")}
              className={`px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                !isTicketLayout
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Formato A4
            </button>
          </div>

          <Button
            variant="primary"
            size="sm"
            onClick={() => window.print()}
          >
            <FiPrinter className="w-4 h-4" />
            <span>Imprimir / PDF</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => window.close()}
          >
            <FiX className="w-4 h-4" />
            <span>Cerrar</span>
          </Button>
        </div>
      </div>

      {/* Documento Imprimible */}
      <div
        className={`mx-auto bg-white text-slate-900 shadow-md print:shadow-none border border-slate-200 print:border-0 ${
          isTicketLayout
            ? "max-w-[80mm] rounded-xl print:rounded-none p-5 print:p-2 text-[11px] font-mono leading-snug"
            : "max-w-3xl rounded-2xl print:rounded-none p-8 sm:p-10 print:p-6 text-xs leading-relaxed"
        }`}
      >
        {/* Cabecera del Hotel + Recuadro de Comprobante */}
        {isTicketLayout ? (
          <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-400">
            <h1 className="text-sm font-black uppercase tracking-wide">
              {data.hotel.name}
            </h1>
            {data.hotel.ruc && <p>RUC: {data.hotel.ruc}</p>}
            {data.hotel.address && (
              <p className="text-[10px] text-slate-600">{data.hotel.address}</p>
            )}
            {data.hotel.phone && (
              <p className="text-[10px] text-slate-600">Tel: {data.hotel.phone}</p>
            )}

            <div className="pt-2 mt-2 border-t border-dashed border-slate-400">
              <p className="font-black text-xs">{documentTitle}</p>
              <p className="font-bold text-xs">
                {data.receiptNumber || `PAGO #${data.id}`}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-6 border-b border-slate-200">
            <div className="space-y-1">
              <h1 className="text-xl font-black tracking-tight text-slate-900">
                {data.hotel.name}
              </h1>
              {data.hotel.address && (
                <p className="text-slate-600">{data.hotel.address}</p>
              )}
              <div className="text-slate-600 flex flex-wrap gap-x-4 gap-y-0.5">
                {data.hotel.phone && <span>Tel: {data.hotel.phone}</span>}
                {data.hotel.email && <span>{data.hotel.email}</span>}
              </div>
            </div>

            <div className="border-2 border-slate-900 rounded-xl px-5 py-3 text-center shrink-0 min-w-52">
              {data.hotel.ruc && (
                <p className="font-mono font-bold text-xs text-slate-700">
                  RUC {data.hotel.ruc}
                </p>
              )}
              <p className="font-black text-sm text-slate-900 mt-0.5">
                {documentTitle}
              </p>
              <p className="font-mono font-bold text-sm text-brand-700 mt-0.5">
                {data.receiptNumber || `PAGO #${data.id}`}
              </p>
            </div>
          </div>
        )}

        {/* Datos del Cliente y Operación */}
        <div
          className={
            isTicketLayout
              ? "py-3 border-b border-dashed border-slate-400 space-y-1 text-[10.5px]"
              : "py-5 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4"
          }
        >
          <div className="space-y-1">
            <p>
              <span className="font-bold">Fecha: </span>
              {formatDateTime(data.createdAt)}
            </p>
            {data.client && (
              <>
                <p>
                  <span className="font-bold">
                    {data.receiptType === "FACTURA" && data.client.businessName
                      ? "Razón Social: "
                      : "Cliente: "}
                  </span>
                  {data.receiptType === "FACTURA" && data.client.businessName
                    ? data.client.businessName
                    : data.client.fullName}
                </p>
                <p>
                  <span className="font-bold">
                    {DOC_TYPE_LABELS[data.client.documentType] ||
                      data.client.documentType}
                    :{" "}
                  </span>
                  {data.client.documentNumber}
                </p>
                {data.receiptType === "FACTURA" && data.client.fiscalAddress && (
                  <p>
                    <span className="font-bold">Dir. Fiscal: </span>
                    {data.client.fiscalAddress}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="space-y-1">
            {data.context.code && (
              <p>
                <span className="font-bold">
                  {data.context.kind === "BOOKING" ? "Reserva: " : "Estadía: "}
                </span>
                {data.context.code}
              </p>
            )}
            {data.context.roomNumber && (
              <p>
                <span className="font-bold">Habitación: </span>
                Hab. {data.context.roomNumber}
                {data.context.roomTypeName
                  ? ` (${data.context.roomTypeName})`
                  : ""}
              </p>
            )}
            {data.context.startDate && data.context.endDate && (
              <p>
                <span className="font-bold">Periodo: </span>
                {formatShortDate(data.context.startDate)} al{" "}
                {formatShortDate(data.context.endDate)}
              </p>
            )}
            <p>
              <span className="font-bold">Método: </span>
              {METHOD_LABELS[data.method] || data.method}
              {data.reference ? ` (Op: ${data.reference})` : ""}
            </p>
          </div>
        </div>

        {/* Detalle de Conceptos */}
        <div
          className={
            isTicketLayout
              ? "py-3 border-b border-dashed border-slate-400 space-y-2"
              : "py-5 border-b border-slate-200"
          }
        >
          <table className="w-full text-left border-collapse">
            <thead>
              <tr
                className={
                  isTicketLayout
                    ? "border-b border-dashed border-slate-400 text-[10px]"
                    : "border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-600"
                }
              >
                <th className={isTicketLayout ? "pb-1" : "py-2 px-3"}>
                  Descripción
                </th>
                <th
                  className={
                    isTicketLayout
                      ? "pb-1 text-right"
                      : "py-2 px-3 text-right w-28"
                  }
                >
                  Importe
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isFullStayFormalReceipt ? (
                <>
                  {/* Línea de Alojamiento */}
                  <tr>
                    <td className={isTicketLayout ? "py-1.5 pr-2" : "py-2.5 px-3"}>
                      <p className="font-semibold">
                        Servicio de hospedaje — Hab. {data.context.roomNumber || ""}
                        {data.context.roomTypeName
                          ? ` (${data.context.roomTypeName})`
                          : ""}
                      </p>
                      {data.context.startDate && data.context.endDate && (
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Del {formatShortDate(data.context.startDate)} al{" "}
                          {formatShortDate(data.context.endDate)}
                        </p>
                      )}
                    </td>
                    <td
                      className={`text-right font-mono font-bold whitespace-nowrap ${
                        isTicketLayout ? "py-1.5" : "py-2.5 px-3"
                      }`}
                    >
                      S/ {(data.context.roomCost ?? receiptTotal).toFixed(2)}
                    </td>
                  </tr>

                  {/* Líneas de Consumos Extras */}
                  {data.context.extraCharges.map((ec, idx) => (
                    <tr key={`${ec.concept}-${idx}`}>
                      <td className={isTicketLayout ? "py-1.5 pr-2" : "py-2 px-3"}>
                        <p className="font-medium">
                          {ec.quantity}x {ec.concept}
                        </p>
                      </td>
                      <td
                        className={`text-right font-mono font-semibold whitespace-nowrap ${
                          isTicketLayout ? "py-1.5" : "py-2 px-3"
                        }`}
                      >
                        S/ {ec.totalPrice.toFixed(2)}
                      </td>
                    </tr>
                  ))}

                  {/* Línea de Descuento si aplica */}
                  {data.context.discount !== null && data.context.discount > 0 && (
                    <tr>
                      <td className={isTicketLayout ? "py-1.5 pr-2 text-slate-600" : "py-2 px-3 text-slate-600"}>
                        Descuento aplicado
                      </td>
                      <td
                        className={`text-right font-mono font-semibold text-rose-700 whitespace-nowrap ${
                          isTicketLayout ? "py-1.5" : "py-2 px-3"
                        }`}
                      >
                        -S/ {data.context.discount.toFixed(2)}
                      </td>
                    </tr>
                  )}
                </>
              ) : (
                <tr>
                  <td className={isTicketLayout ? "py-1.5 pr-2" : "py-2.5 px-3"}>
                    <p className="font-semibold">
                      {isRefund
                        ? `Devolución de adelanto (${data.context.code || "Reserva"})`
                        : data.context.kind === "BOOKING"
                          ? `Adelanto de reserva ${data.context.code || ""} — Hab. ${data.context.roomNumber || ""}`
                          : `Pago / Abono de estadía ${data.context.code || ""} — Hab. ${data.context.roomNumber || ""}`}
                    </p>
                    {data.notes && (
                      <p className="text-[10px] text-slate-500 mt-0.5">
                        {data.notes}
                      </p>
                    )}
                  </td>
                  <td
                    className={`text-right font-mono font-bold whitespace-nowrap ${
                      isTicketLayout ? "py-1.5" : "py-2.5 px-3"
                    }`}
                  >
                    {isRefund ? "-" : ""}S/ {absAmount.toFixed(2)}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Totales e Impuestos */}
        <div
          className={
            isTicketLayout
              ? "py-3 border-b border-dashed border-slate-400 space-y-1"
              : "py-5 flex justify-end border-b border-slate-200"
          }
        >
          <div className={isTicketLayout ? "space-y-1" : "w-full sm:w-72 space-y-1.5"}>
            {isFormalTaxReceipt && (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-600">OP. GRAVADA:</span>
                  <span className="font-mono">S/ {opGravada.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">I.G.V. (18%):</span>
                  <span className="font-mono">S/ {igvAmount.toFixed(2)}</span>
                </div>
              </>
            )}

            <div
              className={`flex justify-between font-black ${
                isTicketLayout
                  ? "text-xs pt-1 border-t border-dashed border-slate-400"
                  : "text-base pt-2 border-t border-slate-300"
              }`}
            >
              <span>{isRefund ? "TOTAL DEVUELTO:" : "IMPORTE TOTAL:"}</span>
              <span className="font-mono">
                {isRefund ? "-" : ""}S/ {receiptTotal.toFixed(2)}
              </span>
            </div>

            {/* Desglose de forma de cancelación en Boleta/Factura cuando hubo adelantos previos */}
            {isFullStayFormalReceipt && previousPaymentsAmount > 0 && (
              <div className="pt-2 mt-2 border-t border-dashed border-slate-300 space-y-0.5 text-[10.5px] text-slate-600">
                <div className="flex justify-between">
                  <span>Adelantos / abonos previos:</span>
                  <span className="font-mono">
                    S/ {previousPaymentsAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-slate-900">
                  <span>
                    Saldo cobrado ({METHOD_LABELS[data.method] || data.method}):
                  </span>
                  <span className="font-mono">S/ {absAmount.toFixed(2)}</span>
                </div>
              </div>
            )}

            {/* Resumen de cuenta para constancias de adelanto o abono (TICKET) */}
            {!isRefund &&
              !isFullStayFormalReceipt &&
              data.context.totalContextAmount !== null &&
              data.context.pendingBalance !== null && (
                <div className="pt-2 mt-2 border-t border-dashed border-slate-300 space-y-0.5 text-[10.5px] text-slate-600">
                  <div className="flex justify-between">
                    <span>
                      Total{" "}
                      {data.context.kind === "BOOKING" ? "reserva" : "cuenta"}:
                    </span>
                    <span className="font-mono">
                      S/ {data.context.totalContextAmount.toFixed(2)}
                    </span>
                  </div>
                  {data.context.paidContextAmount !== null && (
                    <div className="flex justify-between">
                      <span>Acumulado pagado:</span>
                      <span className="font-mono">
                        S/ {data.context.paidContextAmount.toFixed(2)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-slate-900">
                    <span>Saldo pendiente:</span>
                    <span className="font-mono">
                      S/ {data.context.pendingBalance.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
          </div>
        </div>

        {/* Pie del Comprobante */}
        <div className="pt-3 text-center space-y-1 text-[10px] text-slate-500">
          {data.cashierName && <p>Atendido por: {data.cashierName}</p>}
          {data.receiptType === "TICKET" && !isRefund && (
            <p>
              Constancia interna de pago. El comprobante formal (Boleta/Factura)
              se emite al finalizar la estadía.
            </p>
          )}
          <p className="font-semibold text-slate-700 pt-1">
            ¡Gracias por su preferencia!
          </p>
        </div>
      </div>
    </div>
  );
}
