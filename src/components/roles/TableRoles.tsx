"use client";

import {
  FiEdit2,
  FiSlash,
  FiCheckCircle,
  FiShield,
  FiUsers,
  FiKey,
} from "react-icons/fi";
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
import type { SerializedRole } from "@/types/users";

interface TableRolesProps {
  roles: SerializedRole[];
  currentPage: number;
  itemsPerPage: number;
  totalPermissionsCount: number;
  canManage?: boolean;
  onEdit: (role: SerializedRole) => void;
  onDeactivate: (role: SerializedRole) => void;
  onRestore: (role: SerializedRole) => void;
}

export default function TableRoles({
  roles,
  currentPage,
  itemsPerPage,
  totalPermissionsCount,
  canManage = true,
  onEdit,
  onDeactivate,
  onRestore,
}: TableRolesProps) {
  const showActions = canManage;

  return (
    <ErrorBoundary variant="embedded" title="Tabla de Roles y Permisos">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-center w-16">Número</TableHead>
            <TableHead className="text-left">Rol</TableHead>
            <TableHead className="text-center w-44">Permisos</TableHead>
            <TableHead className="text-center w-36">Usuarios</TableHead>
            <TableHead className="text-center w-28">Estado</TableHead>
            {showActions && (
              <TableHead className="text-center w-36">Acciones</TableHead>
            )}
          </TableRow>
        </TableHeader>

        <TableBody>
          {roles.map((role, index) => {
            const correlativeNumber =
              (currentPage - 1) * itemsPerPage + index + 1;
            const isSystemAdmin = role.name === "ADMIN";
            return (
              <TableRow
                key={role.id}
                className={!role.isActive ? "bg-bg-surface/40 opacity-75" : ""}
              >
                <TableCell className="text-center font-mono text-xs text-text-tertiary">
                  {correlativeNumber}
                </TableCell>

                <TableCell>
                  <div className="flex items-start gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-brand-50 border border-brand-200/50 flex items-center justify-center shrink-0 mt-0.5 text-brand-600">
                      <FiShield className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-text-primary">
                        {role.name}
                      </div>
                      <p className="text-xs text-text-secondary mt-0.5">
                        {role.description || "Sin descripción"}
                      </p>
                    </div>
                  </div>
                </TableCell>

                <TableCell className="text-center">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-bg-surface border border-border-default rounded-lg text-xs font-semibold text-text-secondary">
                    <FiKey className="w-3.5 h-3.5 text-brand-600" />
                    <span>
                      {role.permissionIds.length} / {totalPermissionsCount}
                    </span>
                  </span>
                </TableCell>

                <TableCell className="text-center">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                    <FiUsers className="w-3.5 h-3.5 text-text-tertiary" />
                    <span>
                      {role.usersCount}{" "}
                      {role.usersCount === 1 ? "usuario" : "usuarios"}
                    </span>
                  </span>
                </TableCell>

                <TableCell className="text-center">
                  <Badge variant={role.isActive ? "available" : "danger"}>
                    {role.isActive ? "● Activo" : "● Inactivo"}
                  </Badge>
                </TableCell>

                {showActions && (
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {canManage && (
                        <ButtonIcon
                          onClick={() => onEdit(role)}
                          variant="warning"
                          icon={FiEdit2}
                          title={`Editar rol y permisos de "${role.name}"`}
                        />
                      )}

                      {canManage && role.isActive && (
                        <ButtonIcon
                          onClick={() => onDeactivate(role)}
                          variant="danger"
                          icon={FiSlash}
                          disabled={isSystemAdmin}
                          title={
                            isSystemAdmin
                              ? "El rol ADMIN no se puede desactivar"
                              : `Desactivar rol "${role.name}"`
                          }
                        />
                      )}

                      {canManage && !role.isActive && (
                        <ButtonIcon
                          onClick={() => onRestore(role)}
                          variant="success"
                          icon={FiCheckCircle}
                          title={`Habilitar rol "${role.name}"`}
                        />
                      )}
                    </div>
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </ErrorBoundary>
  );
}
