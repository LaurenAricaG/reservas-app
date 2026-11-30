"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { FiCheck, FiAlertCircle, FiEye, FiEyeOff } from "react-icons/fi";
import {
  Modal,
  Input,
  Label,
  Button,
  Select,
  type SelectOption,
} from "@/components/ui";
import { createUserSchema, updateUserSchema } from "@/lib/user/schema";
import { createUserAction, updateUserAction } from "@/lib/user/actions";
import type { SerializedRole, SerializedUser } from "@/types/users";

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: SerializedUser | null;
  roles: SerializedRole[];
  onSuccess: () => void;
}

export default function UserModal({
  isOpen,
  onClose,
  user,
  roles,
  onSuccess,
}: UserModalProps) {
  const isEditing = Boolean(user);

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const roleOptions: SelectOption[] = useMemo(
    () =>
      roles.map((r) => ({
        value: String(r.id),
        label: r.name,
        description: r.description || `${r.permissionIds.length} permisos`,
        disabled: !r.isActive && (!user || user.roleId !== r.id),
      })),
    [roles, user],
  );

  useEffect(() => {
    if (!isOpen) return;

    if (user) {
      setName(user.name);
      setUsername(user.username);
      setEmail(user.email);
      setRoleId(String(user.roleId));
      setPassword("");
    } else {
      const defaultRole =
        roles.find((r) => r.name === "RECEPCIONISTA" && r.isActive) ??
        roles.find((r) => r.isActive) ??
        roles[0];
      setName("");
      setUsername("");
      setEmail("");
      setRoleId(defaultRole ? String(defaultRole.id) : "");
      setPassword("");
    }
    setShowPassword(false);
    setErrors({});
    setServerError(null);
  }, [isOpen, user, roles]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (isEditing && user) {
      const parsed = updateUserSchema.safeParse({
        id: user.id,
        name,
        username,
        email,
        password: password || null,
        roleId: roleId === "" ? 0 : Number(roleId),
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
        const res = await updateUserAction(parsed.data);
        if (res.success) {
          toast.success(res.message || "Usuario actualizado.");
          onSuccess();
          onClose();
        } else {
          if (res.errors) setErrors(res.errors);
          if (res.message) setServerError(res.message);
        }
      } catch (err) {
        console.error(err);
        setServerError("Ocurrió un error inesperado al actualizar el usuario.");
      } finally {
        setLoading(false);
      }
      return;
    }

    const parsed = createUserSchema.safeParse({
      name,
      username,
      email,
      password,
      roleId: roleId === "" ? 0 : Number(roleId),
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
      const res = await createUserAction(parsed.data);
      if (res.success) {
        toast.success(res.message || "Usuario creado.");
        onSuccess();
        onClose();
      } else {
        if (res.errors) setErrors(res.errors);
        if (res.message) setServerError(res.message);
      }
    } catch (err) {
      console.error(err);
      setServerError("Ocurrió un error inesperado al crear el usuario.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Editar Usuario — ${user?.name}` : "Nuevo Usuario"}
      subtitle={
        isEditing
          ? "Actualiza los datos de acceso, rol asignado o contraseña del usuario."
          : "Crea una cuenta de acceso al sistema y asígnale su rol operativo."
      }
      size="md"
      footer={
        <div className="flex items-center justify-end gap-2.5 w-full">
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
            form="user-form"
            variant="primary"
            loading={loading}
          >
            <FiCheck className="w-4 h-4" />
            <span>{isEditing ? "Guardar Cambios" : "Crear Usuario"}</span>
          </Button>
        </div>
      }
    >
      <form
        id="user-form"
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

        <div>
          <Label htmlFor="userName" required>
            Nombre completo
          </Label>
          <Input
            id="userName"
            type="text"
            placeholder="Ej: María López"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (errors.name) setErrors((p) => ({ ...p, name: "" }));
            }}
            error={errors.name}
            className="mt-1"
            autoFocus
          />
        </div>

        <div>
          <Label htmlFor="userUsername" required>
            Usuario de acceso
          </Label>
          <Input
            id="userUsername"
            type="text"
            placeholder="Ej: recepcion1"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (errors.username) setErrors((p) => ({ ...p, username: "" }));
            }}
            error={errors.username}
            className="mt-1 font-mono"
          />
        </div>

        <div>
          <Label htmlFor="userEmail" required>
            Correo electrónico
          </Label>
          <Input
            id="userEmail"
            type="email"
            placeholder="Ej: maria@hotelparty.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((p) => ({ ...p, email: "" }));
            }}
            error={errors.email}
            className="mt-1"
          />
        </div>

        <div>
          <Label htmlFor="userRole" required>
            Rol asignado
          </Label>
          <div className="mt-1">
            <Select
              id="userRole"
              value={roleId}
              onValueChange={(val) => {
                setRoleId(val);
                if (errors.roleId) setErrors((p) => ({ ...p, roleId: "" }));
              }}
              options={roleOptions}
              placeholder="Seleccionar rol..."
              maxVisibleItems={3}
              error={errors.roleId}
            />
          </div>
        </div>

        <div>
          <Label htmlFor="userPassword" required={!isEditing}>
            {isEditing ? "Nueva contraseña (opcional)" : "Contraseña"}
          </Label>
          <div className="relative mt-1">
            <Input
              id="userPassword"
              type={showPassword ? "text" : "password"}
              placeholder={
                isEditing
                  ? "Dejar vacío para mantener la contraseña actual"
                  : "Mínimo 6 caracteres"
              }
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (errors.password) setErrors((p) => ({ ...p, password: "" }));
              }}
              error={errors.password}
              className="pr-10"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-2.5 text-text-tertiary hover:text-text-primary transition-colors cursor-pointer"
              title={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              {showPassword ? (
                <FiEyeOff className="w-4 h-4" />
              ) : (
                <FiEye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
