"use client";

import { FiEye, FiClock, FiUser } from "react-icons/fi";
import ErrorBoundary from "@/components/error/ErrorBoundary";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import Badge from "@/components/ui/Badge";
import ButtonIcon from "@/components/ui/ButtonIcon";
import { ENTITY_LABELS, formatAuditActionLabel } from "./auditLabels";
import type { SerializedAuditLog } from "@/types/audit";

interface TableAuditLogsProps {
  logs: SerializedAuditLog[];
  currentPage: number;
  itemsPerPage: number;
  onViewDetail: (log: SerializedAuditLog) => void;
}

function getActionVariant(
  action: string,
): "available" | "warning" | "danger" | "info" | "brand" | "neutral" {
  const upper = action.toUpperCase();
  if (
    upper.includes("CREATED") ||
    upper.includes("OPENED") ||
    upper.includes("RESTORED") ||
    upper.includes("CHECK_IN")
  ) {
    return "available";
  }
  if (
    upper.includes("DEACTIVATED") ||
    upper.includes("CANCELLED") ||
    upper.includes("DELETED") ||
    upper.includes("NO_SHOW") ||
    upper.includes("CLOSED")
  ) {
    return "danger";
  }
  if (
    upper.includes("UPDATED") ||
    upper.includes("EXTENDED") ||
    upper.includes("CHANGED")
  ) {
    return "warning";
  }
  if (
    upper.includes("PAYMENT") ||
    upper.includes("DEPOSIT") ||
    upper.includes("CHECK_OUT") ||
    upper.includes("EXTRA")
  ) {
    return "info";
  }
  return "neutral";
}

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export default function TableAuditLogs({
  logs,
  currentPage,
  itemsPerPage,
  onViewDetail,
}: TableAuditLogsProps) {
  return (
    <ErrorBoundary variant="embedded" title="Tabla de Auditoría">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-center w-14">Número</TableHead>
            <TableHead className="text-left">Fecha / Hora</TableHead>
            <TableHead className="text-left">Usuario</TableHead>
            <TableHead className="text-left">Módulo</TableHead>
            <TableHead className="text-left">Acción</TableHead>
            <TableHead className="text-center w-24">Detalle</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {logs.map((log, index) => {
            const correlativeNumber =
              (currentPage - 1) * itemsPerPage + index + 1;

            return (
              <TableRow key={log.id}>
                <TableCell className="text-center font-mono text-xs text-text-tertiary">
                  {correlativeNumber}
                </TableCell>

                <TableCell>
                  <div className="flex items-center gap-1.5 text-xs text-text-primary whitespace-nowrap">
                    <FiClock className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
                    <span>{formatDateTime(log.createdAt)}</span>
                  </div>
                </TableCell>

                <TableCell>
                  <div className="flex items-center gap-1.5 text-xs">
                    <FiUser className="w-3.5 h-3.5 text-brand-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-text-primary truncate">
                        {log.userName || "Sistema"}
                      </div>
                      {log.userUsername && (
                        <div className="text-[11px] font-mono text-text-tertiary">
                          @{log.userUsername}
                        </div>
                      )}
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-bg-surface border border-border-default text-xs font-medium text-text-secondary whitespace-nowrap">
                    {ENTITY_LABELS[log.entity] || log.entity}
                    {log.entityId ? ` #${log.entityId}` : ""}
                  </span>
                </TableCell>

                <TableCell>
                  <Badge variant={getActionVariant(log.action)} size="sm">
                    {formatAuditActionLabel(log.action)}
                  </Badge>
                </TableCell>

                <TableCell className="text-center">
                  <div className="flex items-center justify-center">
                    <ButtonIcon
                      onClick={() => onViewDetail(log)}
                      variant="info"
                      icon={FiEye}
                      title={`Ver detalle del registro #${log.id}`}
                    />
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </ErrorBoundary>
  );
}
