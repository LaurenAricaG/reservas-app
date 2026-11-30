"use client";

import { useState } from "react";
import {
  FiActivity,
  FiClock,
  FiUser,
  FiCode,
  FiCopy,
  FiCheck,
  FiArrowRight,
} from "react-icons/fi";
import { Modal, Button, Badge } from "@/components/ui";
import { ENTITY_LABELS, formatAuditActionLabel } from "./auditLabels";
import type { SerializedAuditLog } from "@/types/audit";

interface AuditDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  log: SerializedAuditLog | null;
}

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(new Date(iso));
}

function extractBeforeAfter(details: Record<string, unknown> | null): {
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
} {
  if (!details) return { before: null, after: null };

  // Caso 1: formato explícito { antes: {...}, despues: {...} } o { before: {...}, after: {...} }
  const rawBefore = details.antes ?? details.before ?? details.anterior ?? null;
  const rawAfter = details.despues ?? details.after ?? details.nuevo ?? null;

  if (
    rawBefore &&
    typeof rawBefore === "object" &&
    !Array.isArray(rawBefore) &&
    rawAfter &&
    typeof rawAfter === "object" &&
    !Array.isArray(rawAfter)
  ) {
    return {
      before: rawBefore as Record<string, unknown>,
      after: rawAfter as Record<string, unknown>,
    };
  }

  // Caso 2: formato { cambios: { campo: { antes, despues } } }
  if (
    details.cambios &&
    typeof details.cambios === "object" &&
    !Array.isArray(details.cambios)
  ) {
    const beforeObj: Record<string, unknown> = {};
    const afterObj: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(
      details.cambios as Record<string, unknown>,
    )) {
      if (v && typeof v === "object" && !Array.isArray(v)) {
        const pair = v as Record<string, unknown>;
        if ("antes" in pair || "despues" in pair) {
          beforeObj[k] = pair.antes;
          afterObj[k] = pair.despues;
        } else if ("anterior" in pair || "nuevo" in pair) {
          beforeObj[k] = pair.anterior;
          afterObj[k] = pair.nuevo;
        }
      }
    }
    if (Object.keys(beforeObj).length > 0 || Object.keys(afterObj).length > 0) {
      return { before: beforeObj, after: afterObj };
    }
  }

  // Caso 3: pares de llaves *Anterior / *Nuevo (ej: estadoAnterior / estadoNuevo, rolAnterior / rolNuevo)
  const beforeObj: Record<string, unknown> = {};
  const afterObj: Record<string, unknown> = {};
  for (const key of Object.keys(details)) {
    if (key.endsWith("Anterior")) {
      const base = key.slice(0, -"Anterior".length);
      const newKey = `${base}Nuevo`;
      if (newKey in details) {
        beforeObj[base] = details[key];
        afterObj[base] = details[newKey];
      }
    }
  }

  if (Object.keys(beforeObj).length > 0) {
    return { before: beforeObj, after: afterObj };
  }

  return { before: null, after: null };
}

const VALUE_TRANSLATIONS: Record<string, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  CHECKED_IN: "En estadía",
  CANCELLED: "Cancelada",
  NO_SHOW: "No se presentó",
  ACTIVE: "Activa",
  COMPLETED: "Finalizada",
  AVAILABLE: "Disponible",
  OCCUPIED: "Ocupada",
  RESERVED: "Reservada",
  CLEANING: "En limpieza",
  MAINTENANCE: "Fuera de servicio",
  OPEN: "Abierto",
  CLOSED: "Cerrado",
  CASH: "Efectivo",
  CARD: "Tarjeta",
  TRANSFER: "Transferencia",
  YAPE: "Yape",
  PLIN: "Plin",
  TICKET: "Ticket",
  BOLETA: "Boleta de Venta",
  FACTURA: "Factura",
  RECEPTION: "Recepción",
  WEB: "Web Pública",
  FOREIGNER_CARD: "Carnet de Extranjería",
  PASSPORT: "Pasaporte",
  OTHER: "Otro",
};

const KEY_TRANSLATIONS: Record<string, string> = {
  name: "nombre",
  username: "usuario",
  email: "correo",
  phone: "telefono",
  address: "direccion",
  description: "descripcion",
  checkInTime: "horaCheckIn",
  checkOutTime: "horaCheckOut",
  logoUrl: "urlLogo",
  CASH: "efectivo",
  CARD: "tarjeta",
  TRANSFER: "transferencia",
  YAPE: "yape",
  PLIN: "plin",
};

function localizeJson(value: unknown): unknown {
  if (typeof value === "string") {
    return VALUE_TRANSLATIONS[value] ?? value;
  }
  if (Array.isArray(value)) {
    return value.map(localizeJson);
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[KEY_TRANSLATIONS[k] ?? k] = localizeJson(v);
    }
    return out;
  }
  return value;
}

export default function AuditDetailModal({
  isOpen,
  onClose,
  log,
}: AuditDetailModalProps) {
  const [copied, setCopied] = useState(false);

  if (!log) return null;

  const localizedDetails = log.details
    ? (localizeJson(log.details) as Record<string, unknown>)
    : null;
  const { before, after } = extractBeforeAfter(localizedDetails);
  const fullJson = JSON.stringify(localizedDetails ?? {}, null, 2);

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(fullJson);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Registro de Actividad #${log.id}`}
      subtitle={`${ENTITY_LABELS[log.entity] || log.entity}${log.entityId ? ` #${log.entityId}` : ""} · ${formatAuditActionLabel(log.action)}`}
      size="xl"
      footer={
        <div className="flex justify-end w-full">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Cabecera */}
        <div className="p-3.5 rounded-xl bg-bg-surface border border-border-soft flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <FiUser className="w-3.5 h-3.5 text-brand-600" />
              <strong className="text-text-primary">
                {log.userName || "Sistema"}
              </strong>
              {log.userUsername && (
                <span className="font-mono text-text-tertiary">
                  (@{log.userUsername})
                </span>
              )}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FiClock className="w-3.5 h-3.5 text-text-tertiary" />
              <span>{formatDateTime(log.createdAt)}</span>
            </span>
          </div>
          <Badge variant="brand" size="sm">
            {formatAuditActionLabel(log.action)}
          </Badge>
        </div>

        {/* Mensaje resumen */}
        {log.message && (
          <div className="p-3.5 rounded-xl bg-brand-50/60 border border-brand-200/80 text-xs text-text-primary flex items-start gap-2">
            <FiActivity className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" />
            <span className="font-medium leading-relaxed">{log.message}</span>
          </div>
        )}

        {/* Comparación Antes / Editado */}
        {before && after && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider flex items-center gap-1.5">
              <span>Antes</span>
              <FiArrowRight className="w-3.5 h-3.5 text-brand-600" />
              <span>Lo que se editó</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-xl border border-rose-200 bg-rose-50/40 overflow-hidden">
                <div className="px-3 py-1.5 bg-rose-100/70 border-b border-rose-200 text-[11px] font-bold uppercase tracking-wider text-rose-800">
                  Antes
                </div>
                <pre className="p-3 text-[11px] font-mono text-rose-950 overflow-x-auto leading-relaxed">
                  {JSON.stringify(before, null, 2)}
                </pre>
              </div>

              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 overflow-hidden">
                <div className="px-3 py-1.5 bg-emerald-100/70 border-b border-emerald-200 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                  Después (Editado)
                </div>
                <pre className="p-3 text-[11px] font-mono text-emerald-950 overflow-x-auto leading-relaxed">
                  {JSON.stringify(after, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* JSON Completo */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider flex items-center gap-1.5">
              <FiCode className="w-3.5 h-3.5 text-brand-600" />
              <span>Detalle en Formato JSON</span>
            </h4>
            <button
              type="button"
              onClick={handleCopyJson}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
            >
              {copied ? (
                <>
                  <FiCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">Copiado</span>
                </>
              ) : (
                <>
                  <FiCopy className="w-3.5 h-3.5" />
                  <span>Copiar JSON</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 text-[11px] font-mono overflow-x-auto leading-relaxed border border-slate-800">
            {fullJson}
          </pre>
        </div>
      </div>
    </Modal>
  );
}
