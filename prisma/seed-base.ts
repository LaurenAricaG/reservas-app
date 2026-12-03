import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

/**
 * Siembra BASE de producción (para iniciar el sistema desde cero).
 * Incluye únicamente:
 * 1. Configuración inicial del hotel (HotelConfig)
 * 2. Series de comprobantes (T001, B001, F001)
 * 3. Roles base (ADMIN, RECEPCIONISTA, LIMPIEZA)
 * 4. Los 48 permisos granulares sincronizados y asignados por rol
 * 5. Usuario Administrador inicial (admin / admin123)
 */
export async function seedBase() {
  console.log("🌱 Iniciando siembra BASE del sistema...");

  // 1. Configuración inicial del Hotel
  await prisma.hotelConfig.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: "Hotel Party",
      description:
        "El mejor lugar para tu descanso, eventos y estadías confortables.",
      address: "Av. Principal 123, Miraflores, Lima",
      phone: "+51 987 654 321",
      whatsapp: "+51 987 654 321",
      email: "contacto@hotelparty.com",
      checkInTime: "14:00",
      checkOutTime: "12:00",
      ruc: "20601234567",
    },
  });
  console.log("✔ Configuración inicial del hotel lista");

  // 2. Series de Comprobantes (Ticket, Boleta, Factura)
  const seriesData = [
    { receiptType: "TICKET" as const, series: "T001", currentNumber: 0 },
    { receiptType: "BOLETA" as const, series: "B001", currentNumber: 0 },
    { receiptType: "FACTURA" as const, series: "F001", currentNumber: 0 },
  ];

  for (const s of seriesData) {
    await prisma.receiptSeries.upsert({
      where: { series: s.series },
      update: {},
      create: s,
    });
  }
  console.log("✔ Series de comprobantes listas (T001, B001, F001)");

  // 3. Roles base
  const adminRole = await prisma.role.upsert({
    where: { name: "ADMIN" },
    update: {},
    create: {
      name: "ADMIN",
      description: "Acceso total a todas las funciones y reportes del hotel",
    },
  });

  const recepRole = await prisma.role.upsert({
    where: { name: "RECEPCIONISTA" },
    update: {},
    create: {
      name: "RECEPCIONISTA",
      description:
        "Atención en mostrador, reservas, check-in, check-out y caja",
    },
  });

  const cleanRole = await prisma.role.upsert({
    where: { name: "LIMPIEZA" },
    update: {},
    create: {
      name: "LIMPIEZA",
      description: "Gestión y cambio de estado de habitaciones a disponible",
    },
  });
  console.log("✔ Roles base creados (ADMIN, RECEPCIONISTA, LIMPIEZA)");

  // 4. Permisos Granulares por Módulo y Acción (48 permisos)
  const permissionsList = [
    // Categorías
    { code: "categories:read", name: "Ver categorías", module: "categorias" },
    { code: "categories:create", name: "Crear categorías", module: "categorias" },
    { code: "categories:edit", name: "Editar categorías", module: "categorias" },
    { code: "categories:delete", name: "Desactivar / restaurar categorías", module: "categorias" },

    // Productos / Frigobar
    { code: "products:read", name: "Ver catálogo de productos", module: "productos" },
    { code: "products:create", name: "Crear productos", module: "productos" },
    { code: "products:edit", name: "Editar productos y stock", module: "productos" },
    { code: "products:delete", name: "Desactivar / restaurar productos", module: "productos" },

    // Pisos
    { code: "floors:read", name: "Ver pisos", module: "pisos" },
    { code: "floors:create", name: "Crear pisos", module: "pisos" },
    { code: "floors:edit", name: "Editar pisos", module: "pisos" },
    { code: "floors:delete", name: "Desactivar / restaurar pisos", module: "pisos" },

    // Tipos de Habitación
    { code: "room_types:read", name: "Ver tipos de habitación", module: "tipos_habitacion" },
    { code: "room_types:create", name: "Crear tipos de habitación", module: "tipos_habitacion" },
    { code: "room_types:edit", name: "Editar tipos de habitación", module: "tipos_habitacion" },
    { code: "room_types:delete", name: "Desactivar / restaurar tipos de habitación", module: "tipos_habitacion" },

    // Habitaciones
    { code: "rooms:read", name: "Ver rack y habitaciones", module: "habitaciones" },
    { code: "rooms:create", name: "Crear habitaciones", module: "habitaciones" },
    { code: "rooms:edit", name: "Editar habitaciones", module: "habitaciones" },
    { code: "rooms:delete", name: "Poner fuera de servicio / restaurar", module: "habitaciones" },
    { code: "rooms:clean", name: "Marcar habitación como limpia", module: "habitaciones" },

    // Huéspedes
    { code: "guests:read", name: "Ver directorio de huéspedes", module: "huespedes" },
    { code: "guests:create", name: "Registrar huéspedes", module: "huespedes" },
    { code: "guests:edit", name: "Editar datos de huéspedes", module: "huespedes" },
    { code: "guests:delete", name: "Desactivar / restaurar huéspedes", module: "huespedes" },

    // Caja
    { code: "cash:read", name: "Ver turnos y movimientos de caja", module: "caja" },
    { code: "cash:open", name: "Abrir turno de caja", module: "caja" },
    { code: "cash:close", name: "Cerrar y arquear turno de caja", module: "caja" },

    // Reservas
    { code: "bookings:read", name: "Ver reservas", module: "reservas" },
    { code: "bookings:create", name: "Crear reservas", module: "reservas" },
    { code: "bookings:update", name: "Editar reservas y cobrar adelantos", module: "reservas" },
    { code: "bookings:cancel", name: "Cancelar reservas y marcar no presentado", module: "reservas" },

    // Estadías (Check-In / Check-Out)
    { code: "stays:read", name: "Ver estadías activas e historial", module: "estadias" },
    { code: "stays:checkin", name: "Realizar Check-In y cobrar abonos", module: "estadias" },
    { code: "stays:add_extra", name: "Agregar consumos extras", module: "estadias" },
    { code: "stays:checkout", name: "Realizar Check-Out, liquidación y extensión", module: "estadias" },

    // Usuarios
    { code: "users:read", name: "Ver usuarios del sistema", module: "usuarios" },
    { code: "users:create", name: "Crear usuarios", module: "usuarios" },
    { code: "users:update", name: "Editar usuarios y contraseñas", module: "usuarios" },
    { code: "users:delete", name: "Desactivar / restaurar usuarios", module: "usuarios" },

    // Roles y Permisos
    { code: "roles:read", name: "Ver roles y permisos", module: "roles" },
    { code: "roles:create", name: "Crear roles", module: "roles" },
    { code: "roles:update", name: "Editar roles y asignar permisos", module: "roles" },
    { code: "roles:delete", name: "Desactivar / restaurar roles", module: "roles" },

    // Configuración del Hotel
    { code: "config:read", name: "Ver configuración del hotel", module: "configuracion" },
    { code: "config:update", name: "Editar configuración del hotel", module: "configuracion" },

    // Reportes
    { code: "reports:read", name: "Ver reportes y ganancias", module: "reportes" },

    // Auditoría / Log de Actividades
    { code: "logs:read", name: "Ver bitácora de auditoría y actividad", module: "auditoria" },
  ];

  // Eliminar permisos obsoletos que ya no formen parte del esquema granular
  const validCodes = permissionsList.map((p) => p.code);
  await prisma.permission.deleteMany({
    where: { code: { notIn: validCodes } },
  });

  const recepAllowedCodes = new Set([
    "rooms:read",
    "rooms:clean",
    "guests:read",
    "guests:create",
    "guests:edit",
    "bookings:read",
    "bookings:create",
    "bookings:update",
    "bookings:cancel",
    "stays:read",
    "stays:checkin",
    "stays:add_extra",
    "stays:checkout",
    "cash:read",
    "cash:open",
    "cash:close",
    "products:read",
  ]);

  const cleanAllowedCodes = new Set(["rooms:read", "rooms:clean"]);

  for (const p of permissionsList) {
    const perm = await prisma.permission.upsert({
      where: { code: p.code },
      update: { name: p.name, module: p.module },
      create: p,
    });

    // Asignar todos los permisos al ADMIN
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: { roleId: adminRole.id, permissionId: perm.id },
      },
      update: {},
      create: { roleId: adminRole.id, permissionId: perm.id },
    });

    // Asignar permisos operativos al RECEPCIONISTA
    if (recepAllowedCodes.has(p.code)) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: recepRole.id, permissionId: perm.id },
        },
        update: {},
        create: { roleId: recepRole.id, permissionId: perm.id },
      });
    }

    // Asignar permisos de limpieza al personal de LIMPIEZA
    if (cleanAllowedCodes.has(p.code)) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: { roleId: cleanRole.id, permissionId: perm.id },
        },
        update: {},
        create: { roleId: cleanRole.id, permissionId: perm.id },
      });
    }
  }
  console.log(
    `✔ ${permissionsList.length} permisos granulares sincronizados y asignados`,
  );

  // 5. Usuario Administrador inicial
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash("admin123", salt);

  await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      name: "Administrador",
      username: "admin",
      email: "admin@hotelparty.com",
      passwordHash,
      roleId: adminRole.id,
      isActive: true,
    },
  });
  console.log("✔ Usuario Admin listo (Usuario: admin | Password: admin123)");
}
