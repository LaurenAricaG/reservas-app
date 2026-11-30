export const ENTITY_LABELS: Record<string, string> = {
  Category: "Categoría",
  Product: "Producto",
  Floor: "Piso",
  RoomType: "Tipo de Habitación",
  Room: "Habitación",
  Guest: "Huésped",
  CashShift: "Turno de Caja",
  Booking: "Reserva",
  Stay: "Estadía",
  User: "Usuario",
  Role: "Rol",
  HotelConfig: "Configuración",
};

const ACTION_LABELS: Record<string, string> = {
  // Usuarios y Roles
  USER_CREATED: "Usuario creado",
  USER_UPDATED: "Usuario editado",
  USER_DEACTIVATED: "Usuario desactivado",
  USER_RESTORED: "Usuario habilitado",
  ROLE_CREATED: "Rol creado",
  ROLE_UPDATED: "Rol editado",
  ROLE_DEACTIVATED: "Rol desactivado",
  ROLE_RESTORED: "Rol habilitado",

  // Configuración
  HOTEL_CONFIG_UPDATED: "Configuración actualizada",

  // Caja
  CASH_SHIFT_OPENED: "Turno de caja abierto",
  CASH_SHIFT_CLOSED: "Turno de caja cerrado",

  // Reservas
  BOOKING_CREATED: "Reserva creada",
  BOOKING_UPDATED: "Reserva editada",
  BOOKING_DEPOSIT_REGISTERED: "Adelanto registrado",
  BOOKING_STATUS_CHANGED: "Estado de reserva cambiado",
  BOOKING_CANCELLED: "Reserva cancelada",
  BOOKING_NO_SHOW: "No se presentó",

  // Estadías (Check-In / Check-Out)
  CHECK_IN: "Check-In realizado",
  CHECK_OUT: "Check-Out realizado",
  EXTRA_CHARGE_ADDED: "Consumo agregado",
  STAY_PAYMENT_REGISTERED: "Abono registrado",
  STAY_EXTENDED: "Estadía extendida",

  // Huéspedes
  GUEST_CREATED: "Huésped registrado",
  GUEST_UPDATED: "Huésped editado",
  GUEST_DEACTIVATED: "Huésped desactivado",
  GUEST_RESTORED: "Huésped habilitado",

  // Productos y Categorías
  PRODUCT_CREATED: "Producto creado",
  PRODUCT_UPDATED: "Producto editado",
  PRODUCT_DEACTIVATED: "Producto desactivado",
  PRODUCT_RESTORED: "Producto habilitado",
  CATEGORY_CREATED: "Categoría creada",
  CATEGORY_UPDATED: "Categoría editada",
  CATEGORY_DEACTIVATED: "Categoría desactivada",
  CATEGORY_RESTORED: "Categoría habilitada",

  // Infraestructura
  FLOOR_CREATED: "Piso creado",
  FLOOR_UPDATED: "Piso editado",
  FLOOR_DEACTIVATED: "Piso desactivado",
  FLOOR_RESTORED: "Piso habilitado",
  ROOM_TYPE_CREATED: "Tipo de habitación creado",
  ROOM_TYPE_UPDATED: "Tipo de habitación editado",
  ROOM_TYPE_DEACTIVATED: "Tipo de habitación desactivado",
  ROOM_TYPE_RESTORED: "Tipo de habitación habilitado",
  ROOM_CREATED: "Habitación creada",
  ROOM_UPDATED: "Habitación editada",
  ROOM_STATUS_CHANGED: "Estado de habitación cambiado",
  ROOM_DEACTIVATED: "Habitación fuera de servicio",
  ROOM_RESTORED: "Habitación habilitada",
  ROOM_CLEANED: "Habitación marcada limpia",
};

export function formatAuditActionLabel(action: string): string {
  if (ACTION_LABELS[action]) return ACTION_LABELS[action];

  // Fallback legible si llega una acción nueva no mapeada
  const upper = action.toUpperCase();
  if (upper.endsWith("_CREATED")) return "Registro creado";
  if (upper.endsWith("_UPDATED")) return "Registro editado";
  if (upper.endsWith("_DEACTIVATED") || upper.endsWith("_DELETED")) {
    return "Registro desactivado";
  }
  if (upper.endsWith("_RESTORED")) return "Registro habilitado";

  return action
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}
