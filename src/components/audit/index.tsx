"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { FiActivity } from "react-icons/fi";
import PageHeader from "../ui/PageHeader";
import { Pagination, SearchInput, Select, type SelectOption } from "../ui";
import TableAuditLogs from "./TableAuditLogs";
import AuditDetailModal from "./AuditDetailModal";
import type { SerializedAuditLog } from "@/types/audit";

interface AuditLogsManagementProps {
  initialLogs: SerializedAuditLog[];
  entities: string[];
  overallCount: number;
  totalItems: number;
  totalPages: number;
  currentPage: number;
  itemsPerPage: number;
  search: string;
  entityFilter: string;
}

const ENTITY_LABELS: Record<string, string> = {
  Category: "Categorías",
  Product: "Productos",
  Floor: "Pisos",
  RoomType: "Tipos de Habitación",
  Room: "Habitaciones",
  Guest: "Huéspedes",
  CashShift: "Turno de Caja",
  Booking: "Reservas",
  Stay: "Estadías",
  User: "Usuarios",
  Role: "Roles",
  HotelConfig: "Configuración",
};

export default function AuditLogsManagement({
  initialLogs,
  entities,
  overallCount,
  totalItems,
  totalPages,
  currentPage,
  itemsPerPage,
  search,
}: AuditLogsManagementProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [selectedLog, setSelectedLog] = useState<SerializedAuditLog | null>(
    null,
  );

  const currentEntity = searchParams.get("entity") || "all";

  const entityOptions: SelectOption[] = [
    { value: "all", label: "Todos los módulos" },
    ...entities.map((ent) => ({
      value: ent,
      label: ENTITY_LABELS[ent] || ent,
    })),
  ];

  const handleEntityChange = (val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val === "all") {
      params.delete("entity");
    } else {
      params.set("entity", val);
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Auditoría y Actividad"
        subtitle="Bitácora de solo lectura con el historial completo de acciones realizadas por los usuarios en el sistema."
        breadcrumbs={[
          { label: "admin", href: "/admin" },
          { label: "auditoría" },
        ]}
      />

      <div className="bg-bg-card border border-border-default/80 rounded-2xl shadow-xs">
        <div className="px-6 py-4 border-b border-border-soft flex flex-col xl:flex-row items-stretch xl:items-center gap-4 bg-bg-card justify-between rounded-t-2xl relative z-20">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="w-full sm:w-80">
              <SearchInput
                placeholder="Buscar por acción, módulo o usuario..."
                className="max-w-none"
              />
            </div>

            <div className="w-full sm:w-52">
              <Select
                value={currentEntity}
                onValueChange={handleEntityChange}
                options={entityOptions}
                maxVisibleItems={3}
              />
            </div>
          </div>

          <div className="text-xs text-text-secondary select-none font-medium whitespace-nowrap self-start xl:self-center">
            Total:{" "}
            <span className="font-bold text-text-primary">{totalItems}</span>{" "}
            {totalItems === 1 ? "evento registrado" : "eventos registrados"}
          </div>
        </div>

        {initialLogs.length === 0 ? (
          <div className="p-12 text-center select-none bg-bg-card rounded-b-2xl">
            <FiActivity className="w-10 h-10 text-text-tertiary mx-auto mb-3" />
            <h3 className="text-sm font-bold text-text-primary">
              {overallCount === 0
                ? "Aún no hay actividad registrada"
                : "No se encontraron registros"}
            </h3>
            <p className="text-xs text-text-secondary mt-1 max-w-sm mx-auto">
              {search
                ? `No hay eventos que coincidan con "${search}".`
                : "Intenta cambiar el filtro de módulo seleccionado."}
            </p>
          </div>
        ) : (
          <>
            <TableAuditLogs
              logs={initialLogs}
              currentPage={currentPage}
              itemsPerPage={itemsPerPage}
              onViewDetail={(log) => setSelectedLog(log)}
            />

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              itemsPerPage={itemsPerPage}
            />
          </>
        )}
      </div>

      <AuditDetailModal
        isOpen={Boolean(selectedLog)}
        onClose={() => setSelectedLog(null)}
        log={selectedLog}
      />
    </div>
  );
}
