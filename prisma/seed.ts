import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function main() {
  console.log("🌱 Iniciando la siembra de datos para Hotel 'Party'...");

  // 1. Configuración del Hotel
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
  console.log("✔ Configuración del Hotel lista");

  // 2. Series de Comprobantes (Boleta, Factura, Ticket)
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
  console.log("✔ Series de facturación listas (T001, B001, F001)");

  // 3. Roles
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
  console.log("✔ Roles creados (ADMIN, RECEPCIONISTA, LIMPIEZA)");

  // 4. Permisos Granulares por Módulo y Acción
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
  console.log(`✔ ${permissionsList.length} permisos granulares sincronizados y asignados a los roles`);

  // 5. Usuario Administrador por defecto
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash("admin123", salt);

  await prisma.user.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      name: "Administrador Party",
      username: "admin",
      email: "admin@hotelparty.com",
      passwordHash,
      roleId: adminRole.id,
      isActive: true,
    },
  });
  console.log("✔ Usuario Admin creado (Usuario: admin | Password: admin123)");

  // 6. Categorías y Productos de Frigobar
  const catBebidas = await prisma.category.upsert({
    where: { name: "Bebidas" },
    update: {},
    create: { name: "Bebidas", description: "Gaseosas, cervezas y aguas" },
  });

  const catSnacks = await prisma.category.upsert({
    where: { name: "Snacks" },
    update: {},
    create: { name: "Snacks", description: "Papas, chocolates y galletas" },
  });

  await prisma.product.upsert({
    where: { name: "Cerveza Corona 330ml" },
    update: {},
    create: {
      name: "Cerveza Corona 330ml",
      categoryId: catBebidas.id,
      price: 12.0,
      stock: 50,
    },
  });

  await prisma.product.upsert({
    where: { name: "Inka Cola 500ml" },
    update: {},
    create: {
      name: "Inka Cola 500ml",
      categoryId: catBebidas.id,
      price: 5.0,
      stock: 40,
    },
  });

  await prisma.product.upsert({
    where: { name: "Pringles Original" },
    update: {},
    create: {
      name: "Pringles Original",
      categoryId: catSnacks.id,
      price: 10.0,
      stock: 25,
    },
  });
  console.log("✔ Categorías y productos de frigobar creados");

  // 7. Pisos
  const piso1 = await prisma.floor.upsert({
    where: { number: 1 },
    update: {},
    create: { number: 1, name: "Piso 1" },
  });

  const piso2 = await prisma.floor.upsert({
    where: { number: 2 },
    update: {},
    create: { number: 2, name: "Piso 2" },
  });

  // 8. Tipos de Habitación
  const tipoMatrimonial = await prisma.roomType.upsert({
    where: { name: "Matrimonial" },
    update: {},
    create: {
      name: "Matrimonial",
      description:
        "Cama King Size, baño privado, Smart TV y aire acondicionado",
      basePrice: 90.0,
      hourlyPrice: 35.0,
      maxGuests: 2,
      amenities: ["Wifi", "Smart TV 55", "AC", "Agua Caliente"],
    },
  });

  const tipoSuiteVIP = await prisma.roomType.upsert({
    where: { name: "Suite VIP Party" },
    update: {},
    create: {
      name: "Suite VIP Party",
      description:
        "Jacuzzi con hidromasaje, luces LED fiesta, Smart TV 65 y Frigobar",
      basePrice: 180.0,
      hourlyPrice: 70.0,
      maxGuests: 4,
      amenities: [
        "Wifi",
        "Smart TV 65",
        "Jacuzzi",
        "Frigobar",
        "AC",
        "Luces Party",
      ],
    },
  });

  // 9. Habitaciones demo
  const roomsDemo = [
    { number: "101", floorId: piso1.id, roomTypeId: tipoMatrimonial.id },
    { number: "102", floorId: piso1.id, roomTypeId: tipoMatrimonial.id },
    { number: "201", floorId: piso2.id, roomTypeId: tipoSuiteVIP.id },
    { number: "202", floorId: piso2.id, roomTypeId: tipoSuiteVIP.id },
  ];

  for (const r of roomsDemo) {
    await prisma.room.upsert({
      where: { number: r.number },
      update: {},
      create: r,
    });
  }
  console.log("✔ Pisos, tipos y habitaciones demo creadas");
  console.log("🎉 ¡Siembra de datos completada con éxito!");
}

main()
  .catch((e) => {
    console.error("❌ Error en el Seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
