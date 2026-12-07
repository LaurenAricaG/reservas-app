"use client";

import { useEffect, useState, useRef } from "react";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import Link from "next/link";
import {
  FiMenu,
  FiChevronDown,
  FiLogOut,
  FiGlobe,
  FiBell,
  FiClock,
  FiCheckCircle,
  FiChevronRight,
  FiPlus,
  FiLogIn,
  FiCalendar,
  FiUsers,
  FiDollarSign,
} from "react-icons/fi";
import { MdCleaningServices } from "react-icons/md";
import { toast } from "sonner";
import { cn } from "@/utils/cn.utils";
import { hasPermission } from "@/utils/permissions.utils";

import type {
  HeaderCashShiftInfo,
  HeaderNotificationItem,
} from "./DashboardLayoutClient";

interface HeaderProps {
  collapsed: boolean;
  onToggle: () => void;
  userName?: string;
  userEmail?: string;
  userRole?: string;
  userPermissions?: string[];
  cashShift?: HeaderCashShiftInfo | null;
  notifications?: HeaderNotificationItem[];
  hotelName?: string;
}

export default function Header({
  collapsed,
  onToggle,
  userName = "Usuario",
  userEmail = "",
  userRole = "",
  userPermissions = [],
  cashShift = null,
  notifications = [],
  hotelName = "Hotel Party",
}: HeaderProps) {
  const [greeting, setGreeting] = useState("¡Hola!");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isQuickOpen, setIsQuickOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const quickRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();

  const totalAlerts = notifications.reduce((acc, item) => acc + item.count, 0);

  const quickActions = [
    {
      label: "Nuevo Check-In",
      description: "Registrar ingreso o alquiler",
      href: "/admin/check-in",
      icon: FiLogIn,
      allowed: hasPermission(userPermissions, ["stays:checkin"], userRole),
    },
    {
      label: "Nueva Reserva",
      description: "Ver calendario y reservar",
      href: "/admin/reservas",
      icon: FiCalendar,
      allowed: hasPermission(userPermissions, ["bookings:create"], userRole),
    },
    {
      label: "Check-Out / Salida",
      description: "Liquidar estadía y emitir comprobante",
      href: "/admin/check-out",
      icon: FiLogOut,
      allowed: hasPermission(userPermissions, ["stays:checkout"], userRole),
    },
    {
      label: "Registrar Huésped",
      description: "Agregar cliente al directorio",
      href: "/admin/huespedes",
      icon: FiUsers,
      allowed: hasPermission(userPermissions, ["guests:create"], userRole),
    },
    {
      label: "Turno de Caja",
      description: cashShift?.isOpen ? "Ver o cerrar turno abierto" : "Abrir turno de caja",
      href: "/admin/caja",
      icon: FiDollarSign,
      allowed: hasPermission(userPermissions, ["cash:open", "cash:close"], userRole),
    },
    {
      label: "Habitaciones por limpiar",
      description: "Marcar habitaciones como disponibles",
      href: "/admin/habitaciones?status=CLEANING",
      icon: MdCleaningServices,
      allowed: hasPermission(userPermissions, ["rooms:clean"], userRole),
    },
  ].filter((a) => a.allowed);

  // Generar saludo con primer nombre
  useEffect(() => {
    const firstName = userName.split(" ")[0];
    setGreeting(`¡Hola, ${firstName}!`);
  }, [userName]);

  // Reloj digital en vivo
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("es-PE", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Cerrar menús al cambiar de ruta
  useEffect(() => {
    setIsDropdownOpen(false);
    setIsNotifOpen(false);
    setIsQuickOpen(false);
  }, [pathname]);

  // Cerrar menús al hacer clic fuera o presionar Escape
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
      if (quickRef.current && !quickRef.current.contains(e.target as Node)) {
        setIsQuickOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsDropdownOpen(false);
        setIsNotifOpen(false);
        setIsQuickOpen(false);
      }
    };

    if (isDropdownOpen || isNotifOpen || isQuickOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDropdownOpen, isNotifOpen, isQuickOpen]);

  // Iniciales del usuario
  const getInitials = (name: string) => {
    const parts = name.trim().split(" ");
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return name.slice(0, 2).toUpperCase() || "LA";
  };

  const initials = getInitials(userName);

  return (
    <header className="sticky top-0 right-0 w-full h-16 bg-bg-card border-b border-border-default z-40 flex items-center justify-between px-4 md:px-6 transition-all duration-300 ease-in-out shadow-xs">
      {/* Botón de Hamburguesa + Saludo */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggle}
          className="p-2 rounded-xl text-text-secondary hover:text-text-primary hover:bg-bg-surface transition-colors cursor-pointer"
          title={collapsed ? "Expandir menú" : "Colapsar menú"}
        >
          <FiMenu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-sm md:text-base font-bold text-text-primary leading-none tracking-tight">
            {greeting}
          </h1>
          <p className="text-[11px] text-text-tertiary hidden sm:block mt-0.5">
            {hotelName} · Panel Operativo
          </p>
        </div>
      </div>

      {/* Acciones de la derecha */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Botón de Acceso Rápido (+) */}
        {quickActions.length > 0 && (
          <div ref={quickRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsQuickOpen((prev) => !prev);
                setIsNotifOpen(false);
                setIsDropdownOpen(false);
              }}
              aria-expanded={isQuickOpen}
              aria-label="Accesos rápidos"
              title="Accesos rápidos"
              className={cn(
                "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition shadow-2xs cursor-pointer",
                isQuickOpen && "ring-2 ring-brand-200",
              )}
            >
              <FiPlus
                className={cn(
                  "w-4 h-4 transition-transform duration-150",
                  isQuickOpen && "rotate-45",
                )}
              />
              <span className="hidden sm:inline">Rápido</span>
            </button>

            {isQuickOpen && (
              <div className="fixed inset-x-3 top-18 max-h-[calc(100vh-5.5rem)] overflow-y-auto sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-72 sm:max-h-none bg-bg-card border border-border-default rounded-2xl shadow-xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-2.5 py-1.5 border-b border-border-soft">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                    Accesos Rápidos
                  </span>
                </div>
                <div className="pt-1.5 space-y-1">
                  {quickActions.map((action) => {
                    const Icon = action.icon;
                    return (
                      <Link
                        key={action.href}
                        href={action.href}
                        onClick={() => setIsQuickOpen(false)}
                        className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-bg-surface border border-transparent hover:border-border-soft transition-colors"
                      >
                        <span className="w-8 h-8 rounded-lg bg-brand-50 border border-brand-200/60 text-brand-600 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-text-primary truncate">
                            {action.label}
                          </p>
                          <p className="text-[11px] text-text-tertiary truncate">
                            {action.description}
                          </p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Estado real de Turno de Caja (solo si tiene permiso de caja) */}
        {cashShift && (
          <Link
            href="/admin/caja"
            title={
              cashShift.isOpen
                ? `Turno #${cashShift.shiftId} abierto por ${cashShift.openedByName}`
                : "No hay turno de caja abierto. Clic para abrir."
            }
            className={cn(
              "hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-semibold transition shadow-2xs",
              cashShift.isOpen
                ? "bg-success-bg border-success-border text-success-text hover:opacity-90"
                : "bg-bg-surface border-border-default text-text-secondary hover:border-brand-300",
            )}
          >
            <span
              className={cn(
                "w-2 h-2 rounded-full",
                cashShift.isOpen
                  ? "bg-success-text animate-pulse"
                  : "bg-text-tertiary",
              )}
            />
            <span>{cashShift.isOpen ? "Caja Abierta" : "Caja Cerrada"}</span>
            {cashShift.isOpen && (
              <span className="font-mono font-bold ml-0.5">
                S/ {cashShift.expectedCash.toFixed(2)}
              </span>
            )}
          </Link>
        )}

        {/* Reloj en vivo */}
        <div className="hidden md:flex items-center gap-1.5 text-xs font-medium text-text-secondary bg-bg-surface px-2.5 py-1.5 rounded-lg border border-border-default">
          <FiClock className="w-3.5 h-3.5 text-text-tertiary" />
          <span>{currentTime || "Cargando..."}</span>
        </div>

        {/* Centro de Alertas Operativas */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setIsNotifOpen((prev) => !prev);
              setIsDropdownOpen(false);
              setIsQuickOpen(false);
            }}
            aria-expanded={isNotifOpen}
            aria-label="Alertas operativas"
            className={cn(
              "relative p-2 text-text-secondary hover:text-brand-600 hover:bg-bg-surface rounded-xl transition-colors cursor-pointer",
              isNotifOpen && "bg-bg-surface text-brand-600 ring-2 ring-brand-100",
            )}
            title="Alertas operativas"
          >
            <FiBell className="w-4 h-4" />
            {totalAlerts > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-brand-600 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                {totalAlerts > 9 ? "9+" : totalAlerts}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="fixed inset-x-3 top-18 max-h-[calc(100vh-5.5rem)] overflow-y-auto sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-80 sm:max-h-none bg-bg-card border border-border-default rounded-2xl shadow-xl p-2.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-2.5 py-2 border-b border-border-soft flex items-center justify-between">
                <span className="text-xs font-bold text-text-primary">
                  Alertas Operativas
                </span>
                <span className="text-[11px] font-semibold text-text-tertiary">
                  {totalAlerts > 0 ? `${totalAlerts} pendiente(s)` : "Al día"}
                </span>
              </div>

              {notifications.length === 0 ? (
                <div className="py-8 px-4 text-center space-y-1.5">
                  <FiCheckCircle className="w-6 h-6 text-emerald-600 mx-auto" />
                  <p className="text-xs font-semibold text-text-primary">
                    Todo al día
                  </p>
                  <p className="text-[11px] text-text-tertiary">
                    No hay alertas operativas pendientes para tu rol.
                  </p>
                </div>
              ) : (
                <div className="pt-2 space-y-1.5">
                  {notifications.map((item) => {
                    const dotClass =
                      item.tone === "danger"
                        ? "bg-rose-500"
                        : item.tone === "warning"
                          ? "bg-amber-500"
                          : item.tone === "info"
                            ? "bg-sky-500"
                            : "bg-brand-600";

                    return (
                      <Link
                        key={item.id}
                        href={item.href}
                        onClick={() => setIsNotifOpen(false)}
                        className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl hover:bg-bg-surface border border-transparent hover:border-border-soft transition-colors"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dotClass}`}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-text-primary truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-text-secondary leading-snug mt-0.5">
                              {item.description}
                            </p>
                          </div>
                        </div>
                        <FiChevronRight className="w-4 h-4 text-text-tertiary shrink-0" />
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Perfil de Usuario Interactivo con Dropdown */}
        <div
          ref={dropdownRef}
          className="relative pl-3 border-l border-border-default"
        >
          <button
            type="button"
            onClick={() => {
              setIsDropdownOpen((prev) => !prev);
              setIsNotifOpen(false);
              setIsQuickOpen(false);
            }}
            aria-expanded={isDropdownOpen}
            aria-label="Menú de usuario"
            className={cn(
              "flex items-center gap-2.5 p-1 sm:p-1.5 -m-1 sm:-m-1.5 rounded-xl transition-all duration-200 cursor-pointer select-none group outline-none",
              "hover:bg-bg-surface",
              isDropdownOpen && "bg-bg-surface ring-2 ring-brand-100",
            )}
          >
            {/* Avatar */}
            <div className="relative">
              <div className="w-9 h-9 rounded-full bg-brand-100 border border-brand-200 flex items-center justify-center text-brand-700 font-bold text-xs shadow-xs transition-transform group-hover:scale-105">
                {initials}
              </div>
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-success-text ring-2 ring-bg-card" />
            </div>

            {/* Texto en Desktop */}
            <div className="hidden md:flex flex-col text-left">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-text-primary group-hover:text-brand-600 transition-colors max-w-32.5 truncate">
                  {userName}
                </span>
                <FiChevronDown
                  className={cn(
                    "w-3.5 h-3.5 text-text-tertiary transition-transform duration-200",
                    isDropdownOpen && "rotate-180 text-brand-600",
                  )}
                />
              </div>
              <span className="text-[10px] font-medium text-text-secondary capitalize">
                {userRole || "Sin rol"}
              </span>
            </div>
          </button>

          {/* Menú Desplegable */}
          {isDropdownOpen && (
            <div className="fixed inset-x-3 top-18 max-h-[calc(100vh-5.5rem)] overflow-y-auto sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 sm:w-72 sm:max-h-none bg-bg-card border border-border-default rounded-2xl shadow-xl p-2.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              {/* Tarjeta de Información de Usuario */}
              <div className="p-3 bg-bg-surface rounded-xl border border-border-soft flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-brand-600 text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                  {initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-text-primary truncate">
                    {userName}
                  </p>
                  {userEmail ? (
                    <p className="text-[11px] text-text-secondary truncate mt-0.5">
                      {userEmail}
                    </p>
                  ) : null}
                  <div className="mt-1">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold bg-brand-50 text-brand-700 border border-brand-200 uppercase tracking-wider">
                      {userRole}
                    </span>
                  </div>
                </div>
              </div>

              {/* Opciones del menú */}
              <div className="pt-2.5 space-y-2">
                {/* Botón Ver Portal Web Público */}
                <Link
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setIsDropdownOpen(false)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold bg-brand-50 hover:bg-brand-100 text-brand-700 border border-brand-200 shadow-2xs transition-all duration-200 cursor-pointer text-left"
                >
                  <FiGlobe className="w-4 h-4 text-brand-600 shrink-0" />
                  <span>Ver Portal Web de Reservas</span>
                </Link>

                {/* Botón de Cerrar Sesión */}
                <button
                  type="button"
                  onClick={() => {
                    toast.info("Cerrando sesión...");
                    signOut({ callbackUrl: "/login" });
                  }}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl w-full text-danger-text border border-danger-border hover:bg-danger-bg text-xs font-semibold transition-all duration-200 cursor-pointer text-left"
                >
                  <FiLogOut className="w-4 h-4 shrink-0" />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
