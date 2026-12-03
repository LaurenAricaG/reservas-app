"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { toast } from "sonner";
import { cn } from "@/utils/cn.utils";
import {
  FiGrid,
  FiLogIn,
  FiLogOut,
  FiCalendar,
  FiDollarSign,
  FiShoppingBag,
  FiUsers,
  FiPieChart,
  FiShield,
  FiSettings,
  FiX,
  FiTag,
  FiLayers,
  FiKey,
  FiActivity,
} from "react-icons/fi";
import { MdOutlineMeetingRoom, MdOutlineApartment } from "react-icons/md";
import { hasPermission } from "@/utils/permissions.utils";

interface SidebarProps {
  collapsed: boolean;
  mobileOpen: boolean;
  onClose: () => void;
  userRole?: string;
  userPermissions?: string[];
  hotelName?: string;
  hotelLogoUrl?: string | null;
}

export default function Sidebar({
  collapsed,
  mobileOpen,
  onClose,
  userRole,
  userPermissions = [],
  hotelName = "Hotel Party",
  hotelLogoUrl = null,
}: SidebarProps) {
  const pathname = usePathname();
  const [hoveredItem, setHoveredItem] = useState<{
    label: string;
    rect: DOMRect;
  } | null>(null);
  const [isMobile, setIsMobile] = useState(false);

  // Detectar si la pantalla es móvil
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Limpiar tooltip si cambia el estado de colapsado
  useEffect(() => {
    setHoveredItem(null);
  }, [collapsed]);

  const isVisuallyCollapsed = collapsed && !isMobile;

  // Módulos del Hotel Party PMS agrupados en secuencia operativa
  const navGroups = [
    {
      title: "Operación Diaria",
      items: [
        {
          label: "Rack de Habitaciones",
          href: "/admin",
          icon: FiGrid,
          permission: ["rooms:read", "rooms:clean"],
        },
        {
          label: "Turno de Caja",
          href: "/admin/caja",
          icon: FiDollarSign,
          permission: ["cash:read", "cash:open", "cash:close"],
        },
        {
          label: "Reservas",
          href: "/admin/reservas",
          icon: FiCalendar,
          permission: [
            "bookings:read",
            "bookings:create",
            "bookings:update",
            "bookings:cancel",
          ],
        },
        {
          label: "Check-In / Alquiler",
          href: "/admin/check-in",
          icon: FiLogIn,
          permission: ["stays:read", "stays:checkin", "stays:add_extra"],
        },
        {
          label: "Check-Out / Salidas",
          href: "/admin/check-out",
          icon: FiLogOut,
          permission: ["stays:read", "stays:checkout"],
        },
        {
          label: "Huéspedes",
          href: "/admin/huespedes",
          icon: FiUsers,
          permission: [
            "guests:read",
            "guests:create",
            "guests:edit",
            "guests:delete",
          ],
        },
      ],
    },
    {
      title: "Infraestructura y Catálogo",
      items: [
        {
          label: "Pisos",
          href: "/admin/pisos",
          icon: MdOutlineApartment,
          permission: [
            "floors:read",
            "floors:create",
            "floors:edit",
            "floors:delete",
          ],
        },
        {
          label: "Tipos de Habitación",
          href: "/admin/tipos-habitacion",
          icon: FiLayers,
          permission: [
            "room_types:read",
            "room_types:create",
            "room_types:edit",
            "room_types:delete",
          ],
        },
        {
          label: "Habitaciones",
          href: "/admin/habitaciones",
          icon: MdOutlineMeetingRoom,
          permission: [
            "rooms:read",
            "rooms:create",
            "rooms:edit",
            "rooms:delete",
            "rooms:clean",
          ],
        },
        {
          label: "Categorías",
          href: "/admin/categorias",
          icon: FiTag,
          permission: [
            "categories:read",
            "categories:create",
            "categories:edit",
            "categories:delete",
          ],
        },
        {
          label: "Productos",
          href: "/admin/productos",
          icon: FiShoppingBag,
          permission: [
            "products:read",
            "products:create",
            "products:edit",
            "products:delete",
          ],
        },
      ],
    },
    {
      title: "Administración",
      items: [
        {
          label: "Reportes & Cierre",
          href: "/admin/reportes",
          icon: FiPieChart,
          permission: ["reports:read"],
        },
        {
          label: "Usuarios",
          href: "/admin/usuarios",
          icon: FiShield,
          permission: [
            "users:read",
            "users:create",
            "users:update",
            "users:delete",
          ],
        },
        {
          label: "Roles y Permisos",
          href: "/admin/roles",
          icon: FiKey,
          permission: [
            "roles:read",
            "roles:create",
            "roles:update",
            "roles:delete",
          ],
        },
        {
          label: "Auditoría / Logs",
          href: "/admin/auditoria",
          icon: FiActivity,
          permission: ["logs:read"],
        },
        {
          label: "Configuración",
          href: "/admin/configuracion",
          icon: FiSettings,
          permission: ["config:read", "config:update"],
        },
      ],
    },
  ];

  // Filtrar grupos e ítems según permisos del usuario
  const visibleGroups = navGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        hasPermission(userPermissions, item.permission, userRole),
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <aside
      className={cn(
        "fixed top-0 left-0 h-screen bg-bg-card border-r border-border-default transition-all duration-300 ease-in-out z-50 flex flex-col shadow-xs select-none",
        // Comportamiento móvil (Drawer)
        "w-64 -translate-x-full md:translate-x-0",
        mobileOpen && "translate-x-0",
        // Comportamiento escritorio
        collapsed ? "md:w-20" : "md:w-64",
      )}
    >
      {/* Brand Header */}
      <div
        className={cn(
          "h-16 flex items-center border-b border-border-default shrink-0 px-4 transition-all duration-300",
          collapsed ? "md:justify-center md:px-0" : "justify-between",
        )}
      >
        <Link
          href="/admin"
          className={cn(
            "flex items-center gap-3 overflow-hidden",
            collapsed && "md:justify-center",
          )}
        >
          {hotelLogoUrl ? (
            <img
              src={hotelLogoUrl}
              alt={hotelName}
              className="w-10 h-10 rounded-xl object-cover border border-border-default shadow-sm shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-brand-600 text-white flex items-center justify-center font-black text-lg shadow-sm shrink-0">
              {hotelName.trim().charAt(0).toUpperCase() || "H"}
            </div>
          )}
          <div
            className={cn(
              "transition-all duration-300 overflow-hidden whitespace-nowrap",
              collapsed ? "md:max-w-0 md:opacity-0" : "max-w-40 opacity-100",
            )}
          >
            <h2 className="font-bold text-sm text-text-primary leading-tight truncate">
              {hotelName}
            </h2>
            <span className="text-[10px] font-medium text-text-tertiary">
              Sistema Hotelero
            </span>
          </div>
        </Link>

        {/* Botón cerrar para drawer móvil */}
        <button
          onClick={onClose}
          className="md:hidden p-1.5 text-text-tertiary hover:text-text-primary rounded-lg"
        >
          <FiX className="w-5 h-5" />
        </button>
      </div>

      {/* Lista de Navegación */}
      <nav
        onScroll={() => setHoveredItem(null)}
        className={cn(
          "p-3.5 space-y-4 mt-1 flex-1 min-h-0 overflow-y-auto overflow-x-hidden",
          collapsed && "md:px-2 md:space-y-3",
        )}
      >
        {visibleGroups.map((group, groupIndex) => (
          <div key={group.title} className="space-y-1">
            {!isVisuallyCollapsed ? (
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-text-tertiary">
                {group.title}
              </div>
            ) : (
              groupIndex > 0 && (
                <div className="mx-auto w-7 border-t border-border-default my-2" />
              )
            )}

            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href !== "/admin" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  onMouseEnter={(e) => {
                    if (isVisuallyCollapsed) {
                      const rect = e.currentTarget.getBoundingClientRect();
                      setHoveredItem({ label: item.label, rect });
                    }
                  }}
                  onMouseLeave={() => setHoveredItem(null)}
                  className={cn(
                    "flex items-center transition-all duration-200 group relative rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 select-none",
                    collapsed
                      ? "w-full gap-3 px-3 py-2.5 md:w-12 md:h-11 md:justify-center md:mx-auto md:px-0 md:gap-0"
                      : "w-full gap-3 px-3.5 py-2.5",
                    isActive
                      ? "bg-brand-50 text-brand-700 font-semibold shadow-2xs"
                      : "text-text-secondary hover:bg-brand-50 hover:text-brand-700 hover:shadow-2xs",
                  )}
                  title={isVisuallyCollapsed ? item.label : undefined}
                >
                  <Icon
                    className={cn(
                      "w-4.5 h-4.5 transition-transform duration-200 group-hover:scale-105 shrink-0",
                      isActive
                        ? "text-brand-600 font-bold"
                        : "text-text-tertiary group-hover:text-brand-600",
                    )}
                  />

                  <span
                    className={cn(
                      "text-sm font-medium tracking-normal transition-all duration-300 whitespace-nowrap overflow-hidden",
                      collapsed
                        ? "md:max-w-0 md:w-0 md:opacity-0 md:pointer-events-none"
                        : "max-w-48 opacity-100",
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer: Enlace a Web Pública y Cerrar Sesión */}
      <div
        className={cn(
          "p-3.5 border-t border-border-default space-y-2 bg-bg-surface/50 shrink-0",
          collapsed && "md:px-0 md:flex md:justify-center",
        )}
      >
        {/* Botón Salir */}
        <button
          onClick={() => {
            toast.info("Cerrando sesión...");
            signOut({ callbackUrl: "/login" });
          }}
          onMouseEnter={(e) => {
            if (isVisuallyCollapsed) {
              const rect = e.currentTarget.getBoundingClientRect();
              setHoveredItem({ label: "Cerrar Sesión", rect });
            }
          }}
          onMouseLeave={() => setHoveredItem(null)}
          className={cn(
            "flex items-center rounded-xl border border-danger-border text-danger-text hover:bg-danger-bg transition-all duration-150 cursor-pointer select-none shadow-2xs",
            collapsed
              ? "w-full justify-center px-0 py-3 md:w-12 md:h-12 md:p-0 md:gap-0 md:justify-center md:items-center"
              : "w-full gap-3.5 px-3.5 py-3",
          )}
          title={isVisuallyCollapsed ? "Cerrar Sesión" : undefined}
        >
          <FiLogOut className="w-5 h-5 shrink-0" />
          {!collapsed && (
            <span className="text-sm font-medium transition-all duration-300 whitespace-nowrap overflow-hidden max-w-48 opacity-100">
              Cerrar Sesión
            </span>
          )}
        </button>
      </div>

      {/* Tooltip flotante en estado colapsado */}
      {isVisuallyCollapsed && hoveredItem && (
        <div
          className="fixed px-2.5 py-1.5 bg-text-primary text-bg-page text-xs font-semibold rounded-lg shadow-md z-50 pointer-events-none transition-all duration-200 whitespace-nowrap"
          style={{
            top: `${hoveredItem.rect.top + hoveredItem.rect.height / 2}px`,
            left: `${hoveredItem.rect.right + 12}px`,
            transform: "translateY(-50%)",
          }}
        >
          {hoveredItem.label}
        </div>
      )}
    </aside>
  );
}
