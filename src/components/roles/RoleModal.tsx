"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FiCheck, FiAlertCircle, FiShield } from "react-icons/fi";
import { Modal, Input, Label, Button, Textarea } from "@/components/ui";
import { createRoleSchema, updateRoleSchema } from "@/lib/user/schema";
import { createRoleAction, updateRoleAction } from "@/lib/user/actions";
import type { SerializedPermission, SerializedRole } from "@/types/users";

const MODULE_LABELS: Record<string, string> = {
  auditoria: "Auditoría / Logs",
  caja: "Caja",
  categorias: "Categorías",
  configuracion: "Configuración",
  estadias: "Estadías (Check-In / Out)",
  habitaciones: "Habitaciones",
  huespedes: "Huéspedes",
  pisos: "Pisos",
  productos: "Productos",
  reportes: "Reportes",
  reservas: "Reservas",
  roles: "Roles y Permisos",
  tipos_habitacion: "Tipos de Habitación",
  usuarios: "Usuarios",
};

interface RoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  role?: SerializedRole | null;
  allPermissions: SerializedPermission[];
  onSuccess: () => void;
}

export default function RoleModal({
  isOpen,
  onClose,
  role,
  allPermissions,
  onSuccess,
}: RoleModalProps) {
  const isEditing = Boolean(role);
  const isSystemAdmin = role?.name === "ADMIN";

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const permissionsByModule = useMemo(() => {
    const groups: Record<string, SerializedPermission[]> = {};
    for (const perm of allPermissions) {
      const mod = perm.module || "general";
      if (!groups[mod]) groups[mod] = [];
      groups[mod].push(perm);
    }
    return Object.entries(groups).sort(([a], [b]) => a.localeCompare(b));
  }, [allPermissions]);

  useEffect(() => {
    if (!isOpen) return;

    if (role) {
      setName(role.name);
      setDescription(role.description || "");
      setSelectedIds(role.permissionIds);
    } else {
      setName("");
      setDescription("");
      setSelectedIds([]);
    }
    setErrors({});
    setServerError(null);
  }, [isOpen, role]);

  const togglePermission = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleModule = (modulePerms: SerializedPermission[]) => {
    const moduleIds = modulePerms.map((p) => p.id);
    const allSelected = moduleIds.every((id) => selectedIds.includes(id));

    if (allSelected) {
      setSelectedIds((prev) => prev.filter((id) => !moduleIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...moduleIds])));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (isEditing && role) {
      const parsed = updateRoleSchema.safeParse({
        id: role.id,
        name,
        description: description || null,
        permissionIds: selectedIds,
      });

      if (!parsed.success) {
        const nextErrors: Record<string, string> = {};
        parsed.error.issues.forEach((issue) => {
          const field = issue.path[0] as string;
          if (field && !nextErrors[field]) nextErrors[field] = issue.message;
        });
        setErrors(nextErrors);
        return;
      }

      setErrors({});
      setLoading(true);
      try {
        const res = await updateRoleAction(parsed.data);
        if (res.success) {
          toast.success(res.message || "Rol actualizado.");
          onSuccess();
          onClose();
        } else {
          if (res.errors) setErrors(res.errors);
          if (res.message) setServerError(res.message);
        }
      } catch (err) {
        console.error(err);
        setServerError("Ocurrió un error inesperado al actualizar el rol.");
      } finally {
        setLoading(false);
      }
      return;
    }

    const parsed = createRoleSchema.safeParse({
      name,
      description: description || null,
      permissionIds: selectedIds,
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        const field = issue.path[0] as string;
        if (field && !nextErrors[field]) nextErrors[field] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setLoading(true);
    try {
      const res = await createRoleAction(parsed.data);
      if (res.success) {
        toast.success(res.message || "Rol creado.");
        onSuccess();
        onClose();
      } else {
        if (res.errors) setErrors(res.errors);
        if (res.message) setServerError(res.message);
      }
    } catch (err) {
      console.error(err);
      setServerError("Ocurrió un error inesperado al crear el rol.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Editar Rol — ${role?.name}` : "Nuevo Rol y Permisos"}
      subtitle="Define el nombre del rol y selecciona los permisos habilitados para los usuarios con este perfil."
      className="max-w-2xl"
      footer={
        <div className="flex items-center justify-between gap-2.5 w-full">
          <span className="text-xs text-text-secondary">
            <strong>{selectedIds.length}</strong> de {allPermissions.length}{" "}
            permisos seleccionados
          </span>
          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              disabled={loading}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="role-form"
              variant="primary"
              loading={loading}
            >
              <FiCheck className="w-4 h-4" />
              <span>{isEditing ? "Guardar Permisos" : "Crear Rol"}</span>
            </Button>
          </div>
        </div>
      }
    >
      <form
        id="role-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        {serverError && (
          <div className="p-3 rounded-xl bg-danger-bg border border-danger-border text-danger-text text-xs font-medium flex items-start gap-2">
            <FiAlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4">
          <div>
            <Label htmlFor="roleName" required>
              Nombre del rol
            </Label>
            <Input
              id="roleName"
              type="text"
              placeholder="Ej: SUPERVISOR, CAJERO"
              value={name}
              onChange={(e) => {
                setName(e.target.value.toUpperCase());
                if (errors.name) setErrors((p) => ({ ...p, name: "" }));
              }}
              disabled={isSystemAdmin}
              error={errors.name}
              className="mt-1 font-semibold uppercase"
            />
          </div>

          <div>
            <Label htmlFor="roleDesc">Descripción (opcional)</Label>
            <Textarea
              id="roleDesc"
              rows={1}
              placeholder="Ej: Personal de turno noche en recepción..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              error={errors.description}
              className="mt-1"
            />
          </div>
        </div>

        {/* Matriz de permisos */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-xs font-bold text-text-primary uppercase tracking-wider flex items-center gap-1.5">
              <FiShield className="w-3.5 h-3.5 text-brand-600" />
              <span>Permisos por Módulo</span>
            </h4>
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSelectedIds(allPermissions.map((p) => p.id))}
                className="text-brand-600 hover:text-brand-700 font-semibold cursor-pointer"
              >
                Marcar todos
              </button>
              <span className="text-text-tertiary">·</span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-text-secondary hover:text-text-primary font-medium cursor-pointer"
              >
                Limpiar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1">
            {permissionsByModule.map(([moduleName, perms]) => {
              const allChecked = perms.every((p) => selectedIds.includes(p.id));
              return (
                <div
                  key={moduleName}
                  className="p-3 rounded-xl bg-bg-surface/60 border border-border-default space-y-2"
                >
                  <div className="flex items-center justify-between border-b border-border-soft pb-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
                      {MODULE_LABELS[moduleName] ||
                        moduleName.replace(/_/g, " ")}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleModule(perms)}
                      className="text-[11px] font-semibold text-brand-600 hover:text-brand-700 cursor-pointer"
                    >
                      {allChecked ? "Quitar todos" : "Todos"}
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {perms.map((perm) => {
                      const checked = selectedIds.includes(perm.id);
                      return (
                        <label
                          key={perm.id}
                          className="flex items-start gap-2 cursor-pointer select-none text-xs group"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePermission(perm.id)}
                            className="mt-0.5 rounded border-border-default text-brand-600 focus:ring-brand-500 cursor-pointer"
                          />
                          <div className="leading-tight">
                            <span className="font-medium text-text-primary group-hover:text-brand-700">
                              {perm.name}
                            </span>
                            <span className="block text-[10px] font-mono text-text-tertiary">
                              {perm.code}
                            </span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </form>
    </Modal>
  );
}
