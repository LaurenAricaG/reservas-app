"use client";

import {
  FiEdit2,
  FiSlash,
  FiCheckCircle,
  FiMail,
  FiShield,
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
import type { SerializedUser } from "@/types/users";

interface TableUsersProps {
  users: SerializedUser[];
  currentUserId: number | null;
  currentPage: number;
  itemsPerPage: number;
  canManage?: boolean;
  onEdit: (user: SerializedUser) => void;
  onDeactivate: (user: SerializedUser) => void;
  onRestore: (user: SerializedUser) => void;
}

export default function TableUsers({
  users,
  currentUserId,
  currentPage,
  itemsPerPage,
  canManage = true,
  onEdit,
  onDeactivate,
  onRestore,
}: TableUsersProps) {
  const showActions = canManage;

  return (
    <ErrorBoundary variant="embedded" title="Tabla de Usuarios">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-center w-16">Número</TableHead>
            <TableHead className="text-left">Usuario</TableHead>
            <TableHead className="text-left">Correo</TableHead>
            <TableHead className="text-left w-44">Rol</TableHead>
            <TableHead className="text-center w-28">Estado</TableHead>
            {showActions && (
              <TableHead className="text-center w-36">Acciones</TableHead>
            )}
          </TableRow>
        </TableHeader>

        <TableBody>
          {users.map((user, index) => {
            const correlativeNumber =
              (currentPage - 1) * itemsPerPage + index + 1;
            const isSelf = currentUserId === user.id;
            const initials = user.name
              .split(" ")
              .slice(0, 2)
              .map((part) => part.charAt(0).toUpperCase())
              .join("");

            return (
              <TableRow
                key={user.id}
                className={!user.isActive ? "bg-bg-surface/40 opacity-75" : ""}
              >
                <TableCell className="text-center font-mono text-xs text-text-tertiary">
                  {correlativeNumber}
                </TableCell>

                <TableCell>
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-brand-50 border border-brand-200/50 flex items-center justify-center shrink-0 text-brand-700 font-bold text-xs">
                      {initials}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-text-primary flex items-center gap-1.5">
                        <span>{user.name}</span>
                        {isSelf && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-brand-50 text-brand-700 border border-brand-200">
                            Tú
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] font-mono text-text-tertiary">
                        @{user.username}
                      </p>
                    </div>
                  </div>
                </TableCell>

                <TableCell>
                  <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                    <FiMail className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
                    <span>{user.email}</span>
                  </div>
                </TableCell>

                <TableCell>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-bg-surface border border-border-default rounded-lg text-xs font-semibold text-text-primary">
                    <FiShield className="w-3.5 h-3.5 text-brand-600" />
                    <span>{user.roleName}</span>
                  </span>
                </TableCell>

                <TableCell className="text-center">
                  <Badge variant={user.isActive ? "available" : "danger"}>
                    {user.isActive ? "● Activo" : "● Inactivo"}
                  </Badge>
                </TableCell>

                {showActions && (
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      {canManage && (
                        <ButtonIcon
                          onClick={() => onEdit(user)}
                          variant="warning"
                          icon={FiEdit2}
                          title={`Editar usuario "${user.name}"`}
                        />
                      )}

                      {canManage && user.isActive && (
                        <ButtonIcon
                          onClick={() => onDeactivate(user)}
                          variant="danger"
                          icon={FiSlash}
                          disabled={isSelf}
                          title={
                            isSelf
                              ? "No puedes desactivar tu propia cuenta"
                              : `Desactivar usuario "${user.name}"`
                          }
                        />
                      )}

                      {canManage && !user.isActive && (
                        <ButtonIcon
                          onClick={() => onRestore(user)}
                          variant="success"
                          icon={FiCheckCircle}
                          title={`Habilitar usuario "${user.name}"`}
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
