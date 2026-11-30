"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { FiPlus, FiUsers } from "react-icons/fi";
import PageHeader from "../ui/PageHeader";
import {
  Pagination,
  SearchInput,
  Button,
  ConfirmModal,
  Select,
  type SelectOption,
} from "../ui";
import TableUsers from "./TableUsers";
import UserModal from "./UserModal";
import { toggleUserStatusAction } from "@/lib/user";
import { hasPermission } from "@/utils/permissions.utils";
import type { SerializedRole, SerializedUser } from "@/types/users";

interface UsersManagementProps {
  initialUsers: SerializedUser[];
  roles: SerializedRole[];
  currentUserId: number | null;
  overallUsersCount: number;
  totalItems: number;
  totalPages: number;
  currentPage: number;
  itemsPerPage: number;
  search: string;
  roleFilter: string;
  statusFilter: string;
  permissions: string[];
  userRole?: string | null;
}

export default function UsersManagement({
  initialUsers,
  roles,
  currentUserId,
  overallUsersCount,
  totalItems,
  totalPages,
  currentPage,
  itemsPerPage,
  search,
  permissions,
  userRole,
}: UsersManagementProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Modales Usuario
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<SerializedUser | null>(null);
  const [userStatusTarget, setUserStatusTarget] = useState<{
    user: SerializedUser;
    activate: boolean;
  } | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const canManage = hasPermission(
    permissions,
    ["users:manage", "users:create", "users:update", "users:delete"],
    userRole,
  );

  // Filtros URL
  const currentRole = searchParams.get("role") || "all";
  const currentStatus = searchParams.get("status") || "all";

  const roleFilterOptions: SelectOption[] = [
    { value: "all", label: "Todos los roles" },
    ...roles.map((r) => ({ value: String(r.id), label: r.name })),
  ];

  const statusFilterOptions: SelectOption[] = [
    { value: "all", label: "Todos los estados" },
    { value: "active", label: "Activos" },
    { value: "inactive", label: "Inactivos" },
  ];

  const updateFilter = (key: string, val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (val === "all") {
      params.delete(key);
    } else {
      params.set(key, val);
    }
    params.delete("page");
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleConfirmUserStatus = async () => {
    if (!userStatusTarget) return;
    setIsActionLoading(true);
    try {
      const res = await toggleUserStatusAction(
        userStatusTarget.user.id,
        userStatusTarget.activate,
      );
      if (res.success) {
        toast.success(res.message);
        setUserStatusTarget(null);
        router.refresh();
      } else {
        toast.error(res.message || "No se pudo actualizar el usuario.");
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
        title="Usuarios"
        subtitle="Gestión de cuentas de acceso del personal del hotel (Admin, Recepción, Limpieza)."
        breadcrumbs={[
          { label: "admin", href: "/admin" },
          { label: "usuarios" },
        ]}
        action={
          canManage ? (
            <Button
              variant="primary"
              onClick={() => {
                setSelectedUser(null);
                setIsUserModalOpen(true);
              }}
              className="shadow-2xs font-semibold"
            >
              <FiPlus className="w-4 h-4" />
              <span>Nuevo Usuario</span>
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
                placeholder="Buscar por nombre, usuario o correo..."
                className="max-w-none"
              />
            </div>

            <div className="w-full sm:w-48">
              <Select
                value={currentRole}
                onValueChange={(val) => updateFilter("role", val)}
                options={roleFilterOptions}
                maxVisibleItems={3}
              />
            </div>

            <div className="w-full sm:w-48">
              <Select
                value={currentStatus}
                onValueChange={(val) => updateFilter("status", val)}
                options={statusFilterOptions}
                maxVisibleItems={3}
              />
            </div>
          </div>

          <div className="text-xs text-text-secondary select-none font-medium whitespace-nowrap self-start xl:self-center">
            Total:{" "}
            <span className="font-bold text-text-primary">{totalItems}</span>{" "}
            {totalItems === 1 ? "usuario encontrado" : "usuarios encontrados"}
          </div>
        </div>

        {initialUsers.length === 0 ? (
          <div className="p-12 text-center select-none bg-bg-card rounded-b-2xl">
            <FiUsers className="w-10 h-10 text-text-tertiary mx-auto mb-3" />
            <h3 className="text-sm font-bold text-text-primary">
              {overallUsersCount === 0
                ? "No hay usuarios registrados"
                : "No se encontraron usuarios"}
            </h3>
            <p className="text-xs text-text-secondary mt-1 max-w-sm mx-auto">
              {search
                ? `No hay usuarios que coincidan con "${search}".`
                : "Intenta cambiar los filtros de rol o estado seleccionados."}
            </p>
          </div>
        ) : (
          <>
            <TableUsers
              users={initialUsers}
              currentUserId={currentUserId}
              currentPage={currentPage}
              itemsPerPage={itemsPerPage}
              canManage={canManage}
              onEdit={(user) => {
                setSelectedUser(user);
                setIsUserModalOpen(true);
              }}
              onDeactivate={(user) =>
                setUserStatusTarget({ user, activate: false })
              }
              onRestore={(user) =>
                setUserStatusTarget({ user, activate: true })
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
      <UserModal
        isOpen={isUserModalOpen}
        onClose={() => {
          setIsUserModalOpen(false);
          setSelectedUser(null);
        }}
        user={selectedUser}
        roles={roles}
        onSuccess={() => router.refresh()}
      />

      <ConfirmModal
        isOpen={Boolean(userStatusTarget)}
        onClose={() => setUserStatusTarget(null)}
        onConfirm={handleConfirmUserStatus}
        title={
          userStatusTarget?.activate
            ? `¿Habilitar al usuario "${userStatusTarget.user.name}"?`
            : `¿Desactivar al usuario "${userStatusTarget?.user.name}"?`
        }
        description={
          userStatusTarget?.activate
            ? "El usuario podrá volver a iniciar sesión con sus credenciales."
            : "El usuario ya no podrá iniciar sesión en el sistema hasta ser habilitado nuevamente."
        }
        confirmText={
          userStatusTarget?.activate ? "Sí, habilitar" : "Sí, desactivar"
        }
        cancelText="Cancelar"
        variant={userStatusTarget?.activate ? "success" : "danger"}
        isLoading={isActionLoading}
      />
    </div>
  );
}
