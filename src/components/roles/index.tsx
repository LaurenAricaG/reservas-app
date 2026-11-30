"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { FiPlus, FiShield } from "react-icons/fi";
import PageHeader from "../ui/PageHeader";
import {
  Pagination,
  SearchInput,
  Button,
  ConfirmModal,
  Select,
  type SelectOption,
} from "../ui";
import TableRoles from "./TableRoles";
import RoleModal from "./RoleModal";
import { toggleRoleStatusAction } from "@/lib/user";
import { hasPermission } from "@/utils/permissions.utils";
import type { SerializedPermission, SerializedRole } from "@/types/users";

interface RolesManagementProps {
  initialRoles: SerializedRole[];
  allPermissions: SerializedPermission[];
  overallCount: number;
  totalItems: number;
  totalPages: number;
  currentPage: number;
  itemsPerPage: number;
  search: string;
  statusFilter: string;
  permissions: string[];
  userRole?: string | null;
}

export default function RolesManagement({
  initialRoles,
  allPermissions,
  overallCount,
  totalItems,
  totalPages,
  currentPage,
  itemsPerPage,
  search,
  permissions,
  userRole,
}: RolesManagementProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [selectedRole, setSelectedRole] = useState<SerializedRole | null>(null);
  const [roleStatusTarget, setRoleStatusTarget] = useState<{
    role: SerializedRole;
    activate: boolean;
  } | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const canManage = hasPermission(
    permissions,
    ["roles:create", "roles:update", "roles:delete", "roles:manage", "users:manage"],
    userRole,
  );

  const currentStatus = searchParams.get("status") || "all";

  const statusOptions: SelectOption[] = [
    { value: "all", label: "Todos los estados" },
    { value: "active", label: "Activos" },
    { value: "inactive", label: "Inactivos" },
  ];

  const handleStatusChange = (val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val === "all") {
      params.delete("status");
    } else {
      params.set("status", val);
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleConfirmRoleStatus = async () => {
    if (!roleStatusTarget) return;
    setIsActionLoading(true);
    try {
      const res = await toggleRoleStatusAction(
        roleStatusTarget.role.id,
        roleStatusTarget.activate,
      );
      if (res.success) {
        toast.success(res.message);
        setRoleStatusTarget(null);
        router.refresh();
      } else {
        toast.error(res.message || "No se pudo actualizar el rol.");
      }
    } catch (err) {
      console.error(err);
      toast.error("Ocurrió un error inesperado.");
    } finally {
      setIsActionLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Roles y Permisos"
        subtitle="Configuración de perfiles de acceso y matriz de permisos por módulo del hotel."
        breadcrumbs={[
          { label: "admin", href: "/admin" },
          { label: "roles y permisos" },
        ]}
        action={
          canManage ? (
            <Button
              variant="primary"
              onClick={() => {
                setSelectedRole(null);
                setIsRoleModalOpen(true);
              }}
              className="shadow-2xs font-semibold"
            >
              <FiPlus className="w-4 h-4" />
              <span>Nuevo Rol</span>
            </Button>
          ) : null
        }
      />

      {/* Main Content Card */}
      <div className="bg-bg-card border border-border-default/80 rounded-2xl shadow-xs">
        <div className="px-6 py-4 border-b border-border-soft flex flex-col xl:flex-row items-stretch xl:items-center gap-4 bg-bg-card justify-between rounded-t-2xl relative z-20">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
            <div className="w-full sm:w-80">
              <SearchInput
                placeholder="Buscar por nombre o descripción del rol..."
                className="max-w-none"
              />
            </div>

            <div className="w-full sm:w-48">
              <Select
                value={currentStatus}
                onValueChange={handleStatusChange}
                options={statusOptions}
                maxVisibleItems={3}
              />
            </div>
          </div>

          <div className="text-xs text-text-secondary select-none font-medium whitespace-nowrap self-start xl:self-center">
            Total:{" "}
            <span className="font-bold text-text-primary">{totalItems}</span>{" "}
            {totalItems === 1 ? "rol encontrado" : "roles encontrados"}
          </div>
        </div>

        {initialRoles.length === 0 ? (
          <div className="p-12 text-center select-none bg-bg-card rounded-b-2xl">
            <FiShield className="w-10 h-10 text-text-tertiary mx-auto mb-3" />
            <h3 className="text-sm font-bold text-text-primary">
              {overallCount === 0
                ? "No hay roles registrados"
                : "No se encontraron roles"}
            </h3>
            <p className="text-xs text-text-secondary mt-1 max-w-sm mx-auto">
              {search
                ? `No hay roles que coincidan con "${search}".`
                : "Intenta cambiar el filtro de estado seleccionado."}
            </p>
          </div>
        ) : (
          <>
            <TableRoles
              roles={initialRoles}
              currentPage={currentPage}
              itemsPerPage={itemsPerPage}
              totalPermissionsCount={allPermissions.length}
              canManage={canManage}
              onEdit={(role) => {
                setSelectedRole(role);
                setIsRoleModalOpen(true);
              }}
              onDeactivate={(role) =>
                setRoleStatusTarget({ role, activate: false })
              }
              onRestore={(role) =>
                setRoleStatusTarget({ role, activate: true })
              }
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

      {/* MODALES */}
      <RoleModal
        isOpen={isRoleModalOpen}
        onClose={() => {
          setIsRoleModalOpen(false);
          setSelectedRole(null);
        }}
        role={selectedRole}
        allPermissions={allPermissions}
        onSuccess={() => router.refresh()}
      />

      <ConfirmModal
        isOpen={Boolean(roleStatusTarget)}
        onClose={() => setRoleStatusTarget(null)}
        onConfirm={handleConfirmRoleStatus}
        title={
          roleStatusTarget?.activate
            ? `¿Habilitar el rol "${roleStatusTarget.role.name}"?`
            : `¿Desactivar el rol "${roleStatusTarget?.role.name}"?`
        }
        description={
          roleStatusTarget?.activate
            ? "Los usuarios asignados a este rol recuperarán su acceso según sus permisos."
            : "Al desactivar este rol, todos los usuarios asignados quedarán bloqueados hasta habilitarlo nuevamente."
        }
        confirmText={
          roleStatusTarget?.activate ? "Sí, habilitar rol" : "Sí, desactivar rol"
        }
        cancelText="Cancelar"
        variant={roleStatusTarget?.activate ? "success" : "danger"}
        isLoading={isActionLoading}
      />
    </div>
  );
}
