import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";
import { seedBase } from "./seed-base";

function addDays(base: Date, days: number, hours = 14, minutes = 0): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  d.setHours(hours, minutes, 0, 0);
  return d;
}

function addHours(base: Date, hours: number): Date {
  return new Date(base.getTime() + hours * 60 * 60 * 1000);
}

async function main() {
  console.log("🚀 Poblando base de datos con flujo completo de prueba...");

  // 0. Ejecutar primero la siembra BASE (config, series, roles, 48 permisos y usuario admin)
  await seedBase();

  // 1. Limpiar datos transaccionales previos de prueba para evitar duplicados/colisiones
  await prisma.payment.deleteMany({});
  await prisma.stayExtraCharge.deleteMany({});
  await prisma.stayGuest.deleteMany({});
  await prisma.stay.deleteMany({});
  await prisma.booking.deleteMany({});
  await prisma.cashShift.deleteMany({});

  // Resetear correlativos de comprobantes
  await prisma.receiptSeries.updateMany({
    where: { series: "T001" },
    data: { currentNumber: 0 },
  });
  await prisma.receiptSeries.updateMany({
    where: { series: "B001" },
    data: { currentNumber: 0 },
  });
  await prisma.receiptSeries.updateMany({
    where: { series: "F001" },
    data: { currentNumber: 0 },
  });

  // 1. Obtener roles
  const [adminRole, recepRole, cleanRole] = await Promise.all([
    prisma.role.findUniqueOrThrow({ where: { name: "ADMIN" } }),
    prisma.role.findUniqueOrThrow({ where: { name: "RECEPCIONISTA" } }),
    prisma.role.findUniqueOrThrow({ where: { name: "LIMPIEZA" } }),
  ]);

  // 2. Usuarios de prueba (recepcionistas + limpieza)
  const demoPass = await bcrypt.hash("123456", 10);

  const adminUser = await prisma.user.findUniqueOrThrow({
    where: { username: "admin" },
  });

  const recep1 = await prisma.user.upsert({
    where: { username: "recep1" },
    update: { name: "Carla Morales", roleId: recepRole.id, isActive: true, deletedAt: null },
    create: {
      name: "Carla Morales",
      username: "recep1",
      email: "carla.morales@hotelparty.com",
      passwordHash: demoPass,
      roleId: recepRole.id,
      isActive: true,
    },
  });

  const recep2 = await prisma.user.upsert({
    where: { username: "recep2" },
    update: { name: "Diego Paredes", roleId: recepRole.id, isActive: true, deletedAt: null },
    create: {
      name: "Diego Paredes",
      username: "recep2",
      email: "diego.paredes@hotelparty.com",
      passwordHash: demoPass,
      roleId: recepRole.id,
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { username: "limpieza1" },
    update: { name: "Rosa Quispe", roleId: cleanRole.id, isActive: true, deletedAt: null },
    create: {
      name: "Rosa Quispe",
      username: "limpieza1",
      email: "rosa.quispe@hotelparty.com",
      passwordHash: demoPass,
      roleId: cleanRole.id,
      isActive: true,
    },
  });
  console.log("✔ Usuarios demo listos (admin, recep1, recep2, limpieza1)");

  // 3. Categorías y Productos
  const catBebidas = await prisma.category.upsert({
    where: { name: "Bebidas" },
    update: { isActive: true, deletedAt: null },
    create: { name: "Bebidas", description: "Gaseosas, cervezas, aguas y vinos" },
  });

  const catSnacks = await prisma.category.upsert({
    where: { name: "Snacks" },
    update: { isActive: true, deletedAt: null },
    create: { name: "Snacks", description: "Papas, chocolates, piqueos y galletas" },
  });

  const catAmenities = await prisma.category.upsert({
    where: { name: "Amenities" },
    update: { isActive: true, deletedAt: null },
    create: { name: "Amenities", description: "Artículos de aseo y confort personal" },
  });

  const prodCorona = await prisma.product.upsert({
    where: { name: "Cerveza Corona 330ml" },
    update: { stock: 45, isActive: true, deletedAt: null },
    create: {
      name: "Cerveza Corona 330ml",
      description: "Cerveza rubia importada helada",
      categoryId: catBebidas.id,
      price: 12.0,
      stock: 45,
    },
  });

  const prodInka = await prisma.product.upsert({
    where: { name: "Inka Cola 500ml" },
    update: { stock: 38, isActive: true, deletedAt: null },
    create: {
      name: "Inka Cola 500ml",
      description: "Gaseosa personal bien fría",
      categoryId: catBebidas.id,
      price: 5.0,
      stock: 38,
    },
  });

  const prodAgua = await prisma.product.upsert({
    where: { name: "Agua San Mateo 600ml" },
    update: { stock: 60, isActive: true, deletedAt: null },
    create: {
      name: "Agua San Mateo 600ml",
      description: "Agua mineral sin gas",
      categoryId: catBebidas.id,
      price: 3.5,
      stock: 60,
    },
  });

  const prodVino = await prisma.product.upsert({
    where: { name: "Vino Santiago Queirolo 750ml" },
    update: { stock: 12, isActive: true, deletedAt: null },
    create: {
      name: "Vino Santiago Queirolo 750ml",
      description: "Vino tinto semiseco para celebración",
      categoryId: catBebidas.id,
      price: 45.0,
      stock: 12,
    },
  });

  const prodPringles = await prisma.product.upsert({
    where: { name: "Pringles Original" },
    update: { stock: 22, isActive: true, deletedAt: null },
    create: {
      name: "Pringles Original",
      description: "Papas fritas en tubo 124g",
      categoryId: catSnacks.id,
      price: 10.0,
      stock: 22,
    },
  });

  await prisma.product.upsert({
    where: { name: "Sublime Clásico" },
    update: { stock: 30, isActive: true, deletedAt: null },
    create: {
      name: "Sublime Clásico",
      description: "Chocolate con maní 30g",
      categoryId: catSnacks.id,
      price: 3.0,
      stock: 30,
    },
  });

  await prisma.product.upsert({
    where: { name: "Kit de Aseo Premium" },
    update: { stock: 3, isActive: true, deletedAt: null },
    create: {
      name: "Kit de Aseo Premium",
      description: "Cepillo, pasta dental, rasuradora y crema",
      categoryId: catAmenities.id,
      price: 15.0,
      stock: 3,
    },
  });
  console.log("✔ Categorías y productos demo listos");

  // 4. Pisos (3 pisos)
  const piso1 = await prisma.floor.upsert({
    where: { number: 1 },
    update: { name: "Piso 1", deletedAt: null },
    create: { number: 1, name: "Piso 1" },
  });

  const piso2 = await prisma.floor.upsert({
    where: { number: 2 },
    update: { name: "Piso 2", deletedAt: null },
    create: { number: 2, name: "Piso 2" },
  });

  const piso3 = await prisma.floor.upsert({
    where: { number: 3 },
    update: { name: "Piso 3 - VIP", deletedAt: null },
    create: { number: 3, name: "Piso 3 - VIP" },
  });

  // 5. Tipos de Habitación (4 tipos)
  const tipoSimple = await prisma.roomType.upsert({
    where: { name: "Simple" },
    update: { isActive: true, deletedAt: null },
    create: {
      name: "Simple",
      description: "Habitación cómoda de 1 plaza y media, baño privado y Smart TV",
      basePrice: 65.0,
      hourlyPrice: 25.0,
      maxGuests: 1,
      amenities: ["Wifi", "Smart TV 43", "Agua Caliente"],
    },
  });

  const tipoMatrimonial = await prisma.roomType.upsert({
    where: { name: "Matrimonial" },
    update: { isActive: true, deletedAt: null },
    create: {
      name: "Matrimonial",
      description: "Cama King Size, baño privado, Smart TV y aire acondicionado",
      basePrice: 90.0,
      hourlyPrice: 35.0,
      maxGuests: 2,
      amenities: ["Wifi", "Smart TV 55", "AC", "Agua Caliente"],
    },
  });

  const tipoDoble = await prisma.roomType.upsert({
    where: { name: "Doble Twin" },
    update: { isActive: true, deletedAt: null },
    create: {
      name: "Doble Twin",
      description: "Dos camas de 2 plazas, escritorio de trabajo y aire acondicionado",
      basePrice: 120.0,
      hourlyPrice: 45.0,
      maxGuests: 3,
      amenities: ["Wifi", "Smart TV 50", "AC", "Escritorio"],
    },
  });

  const tipoSuiteVIP = await prisma.roomType.upsert({
    where: { name: "Suite VIP Party" },
    update: { isActive: true, deletedAt: null },
    create: {
      name: "Suite VIP Party",
      description: "Jacuzzi con hidromasaje, luces LED fiesta, Smart TV 65 y Frigobar",
      basePrice: 180.0,
      hourlyPrice: 70.0,
      maxGuests: 4,
      amenities: ["Wifi", "Smart TV 65", "Jacuzzi", "Frigobar", "AC", "Luces Party"],
    },
  });

  // 6. Habitaciones (10 habitaciones cubriendo los 5 estados)
  const roomSpecs = [
    { number: "101", floorId: piso1.id, roomTypeId: tipoMatrimonial.id, status: "OCCUPIED" as const, notes: null },
    { number: "102", floorId: piso1.id, roomTypeId: tipoSimple.id, status: "AVAILABLE" as const, notes: null },
    { number: "103", floorId: piso1.id, roomTypeId: tipoDoble.id, status: "CLEANING" as const, notes: "Check-out reciente, cambiar sábanas" },
    { number: "104", floorId: piso1.id, roomTypeId: tipoSimple.id, status: "AVAILABLE" as const, notes: null },
    { number: "201", floorId: piso2.id, roomTypeId: tipoSuiteVIP.id, status: "RESERVED" as const, notes: "Decoración romántica solicitada" },
    { number: "202", floorId: piso2.id, roomTypeId: tipoSuiteVIP.id, status: "OCCUPIED" as const, notes: null },
    { number: "203", floorId: piso2.id, roomTypeId: tipoMatrimonial.id, status: "CLEANING" as const, notes: "Pendiente desinfección de baño" },
    { number: "301", floorId: piso3.id, roomTypeId: tipoSuiteVIP.id, status: "OCCUPIED" as const, notes: "Cliente frecuente" },
    { number: "302", floorId: piso3.id, roomTypeId: tipoDoble.id, status: "RESERVED" as const, notes: null },
    { number: "303", floorId: piso3.id, roomTypeId: tipoMatrimonial.id, status: "MAINTENANCE" as const, notes: "Reparación de aire acondicionado y grifería" },
  ];

  const roomsMap: Record<string, { id: number; number: string }> = {};
  for (const spec of roomSpecs) {
    const room = await prisma.room.upsert({
      where: { number: spec.number },
      update: {
        floorId: spec.floorId,
        roomTypeId: spec.roomTypeId,
        status: spec.status,
        notes: spec.notes,
        deletedAt: null,
      },
      create: spec,
    });
    roomsMap[spec.number] = room;
  }
  console.log("✔ 3 pisos, 4 tipos y 10 habitaciones en todos los estados creadas");

  // 7. Huéspedes (8 huéspedes variados)
  const guestSpecs = [
    {
      documentType: "DNI" as const,
      documentNumber: "45892147",
      firstName: "Carlos",
      lastName: "Mendoza Silva",
      phone: "987654321",
      email: "carlos.mendoza@gmail.com",
      nationality: "Peruana",
      originCity: "Lima",
    },
    {
      documentType: "DNI" as const,
      documentNumber: "72910482",
      firstName: "María",
      lastName: "Vargas Torres",
      phone: "991234567",
      email: "maria.vargas@hotmail.com",
      nationality: "Peruana",
      originCity: "Arequipa",
      notes: "Prefiere almohadas extras",
    },
    {
      documentType: "RUC" as const,
      documentNumber: "20601234599",
      firstName: "Roberto",
      lastName: "Salazar Ruiz",
      phone: "945112233",
      email: "facturacion@constructoranorte.pe",
      nationality: "Peruana",
      originCity: "Trujillo",
      businessName: "CONSTRUCTORA NORTE S.A.C.",
      fiscalAddress: "Av. España 450, Trujillo",
    },
    {
      documentType: "PASSPORT" as const,
      documentNumber: "AB7418529",
      firstName: "Lucas",
      lastName: "Fernández Gómez",
      phone: "+54 911 4521889",
      email: "lucas.fg@gmail.com",
      nationality: "Argentina",
      originCity: "Buenos Aires",
    },
    {
      documentType: "DNI" as const,
      documentNumber: "70458912",
      firstName: "Andrea",
      lastName: "Castillo Rojas",
      phone: "964785214",
      email: "andrea.castillo@gmail.com",
      nationality: "Peruana",
      originCity: "Cusco",
    },
    {
      documentType: "FOREIGNER_CARD" as const,
      documentNumber: "004512896",
      firstName: "Camila",
      lastName: "Restrepo Valencia",
      phone: "978123456",
      email: "camila.restrepo@gmail.com",
      nationality: "Colombiana",
      originCity: "Medellín",
    },
    {
      documentType: "DNI" as const,
      documentNumber: "41258963",
      firstName: "Jorge",
      lastName: "Ramos Peña",
      phone: "951753852",
      email: "jorge.ramos@gmail.com",
      nationality: "Peruana",
      originCity: "Piura",
    },
    {
      documentType: "RUC" as const,
      documentNumber: "20554433221",
      firstName: "Elena",
      lastName: "Navarro Soto",
      phone: "988456123",
      email: "elena@importacionesdelperu.com",
      nationality: "Peruana",
      originCity: "Lima",
      businessName: "IMPORTACIONES DEL PERÚ E.I.R.L.",
      fiscalAddress: "Jr. Lampa 820, Cercado de Lima",
    },
  ];

  const guests: Array<{ id: number; firstName: string; lastName: string }> = [];
  for (const g of guestSpecs) {
    const guest = await prisma.guest.upsert({
      where: { documentNumber: g.documentNumber },
      update: { ...g, deletedAt: null },
      create: g,
    });
    guests.push(guest);
  }
  console.log("✔ 8 huéspedes (DNI, RUC, Pasaporte, CE) creados");

  const now = new Date();

  // 8. Turnos de Caja (2 cerrados de ayer + 1 ABIERTO hoy)
  const shiftYesterdayMorning = await prisma.cashShift.create({
    data: {
      userId: recep1.id,
      openedAt: addDays(now, -1, 7, 30),
      closedAt: addDays(now, -1, 15, 0),
      initialCash: 100.0,
      expectedCash: 280.0,
      actualCash: 280.0,
      difference: 0.0,
      status: "CLOSED",
      notes: "Turno mañana cuadrado sin novedades.",
    },
  });

  const shiftYesterdayAfternoon = await prisma.cashShift.create({
    data: {
      userId: recep2.id,
      openedAt: addDays(now, -1, 15, 5),
      closedAt: addDays(now, -1, 23, 0),
      initialCash: 120.0,
      expectedCash: 260.0,
      actualCash: 265.0,
      difference: 5.0,
      status: "CLOSED",
      notes: "Turno tarde con sobrante de S/ 5.00 por vuelto.",
    },
  });

  const shiftTodayOpen = await prisma.cashShift.create({
    data: {
      userId: recep1.id,
      openedAt: addDays(now, 0, 8, 0),
      initialCash: 150.0,
      status: "OPEN",
      notes: "Turno mañana de hoy operativo.",
    },
  });
  console.log("✔ 3 turnos de caja creados (2 cerrados + 1 abierto hoy)");

  // Helpers para correlativos de comprobantes
  let tSeq = 0;
  let bSeq = 0;
  let fSeq = 0;
  const nextTicket = () => `T001-${String(++tSeq).padStart(8, "0")}`;
  const nextBoleta = () => `B001-${String(++bSeq).padStart(8, "0")}`;
  const nextFactura = () => `F001-${String(++fSeq).padStart(8, "0")}`;

  // 9. RESERVAS (Múltiples reservas en las mismas habitaciones: 101 y 201)
  // --- HABITACIÓN 201 (3 reservas: pasada finalizada, HOY confirmada web, próxima semana pendiente) ---
  const b201Past = await prisma.booking.create({
    data: {
      code: "RES-2026-0001",
      origin: "RECEPTION",
      roomId: roomsMap["201"].id,
      guestId: guests[2].id, // Roberto Salazar (RUC)
      checkInDate: addDays(now, -2, 14, 0),
      checkOutDate: addDays(now, -1, 12, 0),
      numberOfGuests: 2,
      status: "CHECKED_IN",
      totalPrice: 180.0,
      depositPaid: 180.0,
      receptionNotes: "Estadía corporativa facturada",
    },
  });

  const b201Today = await prisma.booking.create({
    data: {
      code: "RES-2026-0002",
      origin: "WEB",
      roomId: roomsMap["201"].id,
      guestId: guests[1].id, // María Vargas
      checkInDate: addDays(now, 0, 15, 0),
      checkOutDate: addDays(now, 2, 12, 0),
      numberOfGuests: 2,
      status: "CONFIRMED",
      totalPrice: 360.0,
      depositPaid: 100.0,
      clientNotes: "Llegamos a las 3pm, por favor preparar jacuzzi.",
      receptionNotes: "Adelanto verificado por Yape",
    },
  });

  await prisma.booking.create({
    data: {
      code: "RES-2026-0003",
      origin: "WEB",
      roomId: roomsMap["201"].id,
      guestId: guests[3].id, // Lucas Fernández (Pasaporte)
      checkInDate: addDays(now, 5, 14, 0),
      checkOutDate: addDays(now, 7, 12, 0),
      numberOfGuests: 2,
      status: "PENDING",
      totalPrice: 360.0,
      depositPaid: 0.0,
      clientNotes: "Reserva desde Argentina, pago al llegar.",
    },
  });

  // --- HABITACIÓN 101 (3 reservas: actual en estadía, en 3 días confirmada, en 8 días pendiente) ---
  const b101Active = await prisma.booking.create({
    data: {
      code: "RES-2026-0004",
      origin: "RECEPTION",
      roomId: roomsMap["101"].id,
      guestId: guests[0].id, // Carlos Mendoza
      checkInDate: addDays(now, 0, 10, 0),
      checkOutDate: addDays(now, 2, 12, 0),
      numberOfGuests: 2,
      status: "CHECKED_IN",
      totalPrice: 180.0,
      depositPaid: 90.0,
      receptionNotes: "Dejó adelanto de 1 noche en efectivo",
    },
  });

  const b101Future1 = await prisma.booking.create({
    data: {
      code: "RES-2026-0005",
      origin: "RECEPTION",
      roomId: roomsMap["101"].id,
      guestId: guests[4].id, // Andrea Castillo
      checkInDate: addDays(now, 3, 14, 0),
      checkOutDate: addDays(now, 5, 12, 0),
      numberOfGuests: 2,
      status: "CONFIRMED",
      totalPrice: 180.0,
      depositPaid: 90.0,
      receptionNotes: "Adelanto vía Plin",
    },
  });

  await prisma.booking.create({
    data: {
      code: "RES-2026-0006",
      origin: "WEB",
      roomId: roomsMap["101"].id,
      guestId: guests[5].id, // Camila Restrepo
      checkInDate: addDays(now, 8, 14, 0),
      checkOutDate: addDays(now, 10, 12, 0),
      numberOfGuests: 2,
      status: "PENDING",
      totalPrice: 180.0,
      depositPaid: 0.0,
    },
  });

  // --- HABITACIÓN 102 (1 reserva futura confirmada) ---
  const b102Future = await prisma.booking.create({
    data: {
      code: "RES-2026-0007",
      origin: "RECEPTION",
      roomId: roomsMap["102"].id,
      guestId: guests[6].id, // Jorge Ramos
      checkInDate: addDays(now, 4, 14, 0),
      checkOutDate: addDays(now, 6, 12, 0),
      numberOfGuests: 1,
      status: "CONFIRMED",
      totalPrice: 130.0,
      depositPaid: 65.0,
    },
  });

  // --- HABITACIÓN 302 (1 reserva pendiente para mañana sin adelanto) ---
  await prisma.booking.create({
    data: {
      code: "RES-2026-0008",
      origin: "WEB",
      roomId: roomsMap["302"].id,
      guestId: guests[7].id, // Elena Navarro (RUC)
      checkInDate: addDays(now, 1, 14, 0),
      checkOutDate: addDays(now, 3, 12, 0),
      numberOfGuests: 2,
      status: "PENDING",
      totalPrice: 240.0,
      depositPaid: 0.0,
      clientNotes: "Necesitamos factura a nombre de la empresa",
    },
  });

  // --- HABITACIÓN 104 (1 cancelada + 1 no se presentó para probar filtros) ---
  await prisma.booking.create({
    data: {
      code: "RES-2026-0009",
      origin: "WEB",
      roomId: roomsMap["104"].id,
      guestId: guests[6].id,
      checkInDate: addDays(now, -1, 14, 0),
      checkOutDate: addDays(now, 0, 12, 0),
      numberOfGuests: 1,
      status: "CANCELLED",
      totalPrice: 65.0,
      depositPaid: 0.0,
      receptionNotes: "Cliente canceló por cambio de vuelo",
    },
  });

  await prisma.booking.create({
    data: {
      code: "RES-2026-0010",
      origin: "RECEPTION",
      roomId: roomsMap["104"].id,
      guestId: guests[4].id,
      checkInDate: addDays(now, -2, 14, 0),
      checkOutDate: addDays(now, -1, 12, 0),
      numberOfGuests: 1,
      status: "NO_SHOW",
      totalPrice: 65.0,
      depositPaid: 0.0,
      receptionNotes: "No se presentó hasta medianoche",
    },
  });
  console.log("✔ 10 reservas creadas (incluye 3 en Hab. 201 y 3 en Hab. 101)");

  // 10. ESTADÍAS (2 COMPLETED de ayer + 3 ACTIVE hoy)
  // --- Estadía Finalizada #1 (Hab. 201, corporativa con Factura) ---
  const stayPast201 = await prisma.stay.create({
    data: {
      code: "EST-2026-0001",
      roomId: roomsMap["201"].id,
      primaryGuestId: guests[2].id,
      bookingId: b201Past.id,
      checkInAt: addDays(now, -2, 14, 15),
      expectedCheckOut: addDays(now, -1, 12, 0),
      actualCheckOut: addDays(now, -1, 11, 40),
      status: "COMPLETED",
      roomPrice: 180.0,
      totalRoomCost: 180.0,
      totalExtraCost: 24.0,
      securityDeposit: 0.0,
      discount: 0.0,
      totalAmount: 204.0,
      paidAmount: 204.0,
    },
  });

  await prisma.stayExtraCharge.create({
    data: {
      stayId: stayPast201.id,
      productId: prodCorona.id,
      concept: "Cerveza Corona 330ml",
      quantity: 2,
      unitPrice: 12.0,
      totalPrice: 24.0,
      registeredById: recep1.id,
    },
  });

  // --- Estadía Finalizada #2 (Hab. 103, Walk-in con Boleta, dejó habitación En Limpieza) ---
  const stayPast103 = await prisma.stay.create({
    data: {
      code: "EST-2026-0002",
      roomId: roomsMap["103"].id,
      primaryGuestId: guests[5].id,
      checkInAt: addDays(now, -1, 16, 0),
      expectedCheckOut: addDays(now, 0, 12, 0),
      actualCheckOut: addHours(now, -1),
      status: "COMPLETED",
      roomPrice: 120.0,
      totalRoomCost: 120.0,
      totalExtraCost: 15.0,
      securityDeposit: 0.0,
      discount: 0.0,
      totalAmount: 135.0,
      paidAmount: 135.0,
    },
  });

  await prisma.stayExtraCharge.createMany({
    data: [
      {
        stayId: stayPast103.id,
        productId: prodInka.id,
        concept: "Inka Cola 500ml",
        quantity: 1,
        unitPrice: 5.0,
        totalPrice: 5.0,
        registeredById: recep2.id,
      },
      {
        stayId: stayPast103.id,
        productId: prodPringles.id,
        concept: "Pringles Original",
        quantity: 1,
        unitPrice: 10.0,
        totalPrice: 10.0,
        registeredById: recep2.id,
      },
    ],
  });

  // --- Estadía ACTIVA #1 (Hab. 101, viene de reserva b101Active, con consumos y saldo pendiente) ---
  const stayActive101 = await prisma.stay.create({
    data: {
      code: "EST-2026-0003",
      roomId: roomsMap["101"].id,
      primaryGuestId: guests[0].id, // Carlos Mendoza
      bookingId: b101Active.id,
      checkInAt: addDays(now, 0, 10, 15),
      expectedCheckOut: addDays(now, 2, 12, 0),
      status: "ACTIVE",
      roomPrice: 90.0,
      totalRoomCost: 180.0,
      totalExtraCost: 22.0,
      securityDeposit: 20.0,
      discount: 0.0,
      totalAmount: 202.0,
      paidAmount: 90.0, // Saldo pendiente: S/ 112.00
    },
  });

  await prisma.stayExtraCharge.createMany({
    data: [
      {
        stayId: stayActive101.id,
        productId: prodCorona.id,
        concept: "Cerveza Corona 330ml",
        quantity: 1,
        unitPrice: 12.0,
        totalPrice: 12.0,
        registeredById: recep1.id,
      },
      {
        stayId: stayActive101.id,
        productId: prodPringles.id,
        concept: "Pringles Original",
        quantity: 1,
        unitPrice: 10.0,
        totalPrice: 10.0,
        registeredById: recep1.id,
      },
    ],
  });

  // --- Estadía ACTIVA #2 (Hab. 202, Walk-in con SALIDA VENCIDA hace 2h + garantía S/ 50 + consumos) ---
  const stayActive202 = await prisma.stay.create({
    data: {
      code: "EST-2026-0004",
      roomId: roomsMap["202"].id,
      primaryGuestId: guests[3].id, // Lucas Fernández
      checkInAt: addDays(now, -1, 15, 0),
      expectedCheckOut: addHours(now, -2), // ¡Vencida hace 2 horas!
      status: "ACTIVE",
      roomPrice: 180.0,
      totalRoomCost: 180.0,
      totalExtraCost: 48.5,
      securityDeposit: 50.0,
      discount: 0.0,
      totalAmount: 228.5,
      paidAmount: 180.0, // Debe solo consumos (S/ 48.50)
    },
  });

  await prisma.stayExtraCharge.createMany({
    data: [
      {
        stayId: stayActive202.id,
        productId: prodVino.id,
        concept: "Vino Santiago Queirolo 750ml",
        quantity: 1,
        unitPrice: 45.0,
        totalPrice: 45.0,
        registeredById: recep2.id,
      },
      {
        stayId: stayActive202.id,
        productId: prodAgua.id,
        concept: "Agua San Mateo 600ml",
        quantity: 1,
        unitPrice: 3.5,
        totalPrice: 3.5,
        registeredById: recep2.id,
      },
    ],
  });

  // --- Estadía ACTIVA #3 (Hab. 301, Walk-in corporativo PAGADO 100% + garantía S/ 30) ---
  const stayActive301 = await prisma.stay.create({
    data: {
      code: "EST-2026-0005",
      roomId: roomsMap["301"].id,
      primaryGuestId: guests[7].id, // Elena Navarro (RUC)
      checkInAt: addDays(now, 0, 9, 30),
      expectedCheckOut: addDays(now, 1, 12, 0),
      status: "ACTIVE",
      roomPrice: 180.0,
      totalRoomCost: 180.0,
      totalExtraCost: 0.0,
      securityDeposit: 30.0,
      discount: 0.0,
      totalAmount: 180.0,
      paidAmount: 180.0, // Totalmente pagado
    },
  });
  console.log("✔ 5 estadías creadas (3 activas + 2 finalizadas)");

  // 11. PAGOS vinculados a los turnos de caja
  await prisma.payment.createMany({
    data: [
      // Turno ayer mañana (CASH 180 -> expected 100 + 180 = 280)
      {
        stayId: stayPast201.id,
        bookingId: b201Past.id,
        cashShiftId: shiftYesterdayMorning.id,
        amount: 180.0,
        method: "CASH",
        receiptType: "FACTURA",
        receiptNumber: nextFactura(),
        notes: "Liquidación corporativa Hab. 201",
        createdAt: addDays(now, -1, 11, 40),
      },
      {
        stayId: stayPast201.id,
        cashShiftId: shiftYesterdayMorning.id,
        amount: 24.0,
        method: "YAPE",
        receiptType: "TICKET",
        receiptNumber: nextTicket(),
        reference: "YAP-991022",
        notes: "Consumos frigobar Hab. 201",
        createdAt: addDays(now, -1, 11, 42),
      },
      // Turno ayer tarde (CASH 140 -> expected 120 + 140 = 260)
      {
        stayId: stayActive202.id,
        cashShiftId: shiftYesterdayAfternoon.id,
        amount: 140.0,
        method: "CASH",
        receiptType: "TICKET",
        receiptNumber: nextTicket(),
        notes: "Abono inicial efectivo Hab. 202",
        createdAt: addDays(now, -1, 15, 10),
      },
      {
        stayId: stayActive202.id,
        cashShiftId: shiftYesterdayAfternoon.id,
        amount: 40.0,
        method: "CARD",
        receiptType: "TICKET",
        receiptNumber: nextTicket(),
        reference: "POS-441209",
        notes: "Complemento tarifa Hab. 202",
        createdAt: addDays(now, -1, 15, 12),
      },
      // Turno HOY ABIERTO (Efectivo + Yape + Plin + Tarjeta)
      {
        bookingId: b101Active.id,
        stayId: stayActive101.id,
        cashShiftId: shiftTodayOpen.id,
        amount: 90.0,
        method: "CASH",
        receiptType: "TICKET",
        receiptNumber: nextTicket(),
        notes: "Adelanto 1 noche Hab. 101",
        createdAt: addDays(now, 0, 10, 15),
      },
      {
        stayId: stayPast103.id,
        cashShiftId: shiftTodayOpen.id,
        amount: 135.0,
        method: "CASH",
        receiptType: "BOLETA",
        receiptNumber: nextBoleta(),
        notes: "Check-Out Hab. 103 (estadía + consumos)",
        createdAt: addHours(now, -1),
      },
      {
        bookingId: b201Today.id,
        cashShiftId: shiftTodayOpen.id,
        amount: 100.0,
        method: "YAPE",
        receiptType: "TICKET",
        receiptNumber: nextTicket(),
        reference: "YAP-884512",
        notes: "Adelanto reserva web RES-2026-0002",
        createdAt: addDays(now, 0, 9, 0),
      },
      {
        bookingId: b101Future1.id,
        cashShiftId: shiftTodayOpen.id,
        amount: 90.0,
        method: "PLIN",
        receiptType: "TICKET",
        receiptNumber: nextTicket(),
        reference: "PLN-330198",
        notes: "Adelanto reserva futura RES-2026-0005",
        createdAt: addDays(now, 0, 11, 20),
      },
      {
        bookingId: b102Future.id,
        cashShiftId: shiftTodayOpen.id,
        amount: 65.0,
        method: "TRANSFER",
        receiptType: "TICKET",
        receiptNumber: nextTicket(),
        reference: "BCP-774125",
        notes: "Adelanto reserva RES-2026-0007",
        createdAt: addDays(now, 0, 12, 10),
      },
      {
        stayId: stayActive301.id,
        cashShiftId: shiftTodayOpen.id,
        amount: 180.0,
        method: "CARD",
        receiptType: "TICKET",
        receiptNumber: nextTicket(),
        reference: "POS-902311",
        notes: "Pago total estadía Hab. 301",
        createdAt: addDays(now, 0, 9, 35),
      },
    ],
  });

  // Sincronizar ReceiptSeries
  await Promise.all([
    prisma.receiptSeries.updateMany({
      where: { series: "T001" },
      data: { currentNumber: tSeq },
    }),
    prisma.receiptSeries.updateMany({
      where: { series: "B001" },
      data: { currentNumber: bSeq },
    }),
    prisma.receiptSeries.updateMany({
      where: { series: "F001" },
      data: { currentNumber: fSeq },
    }),
  ]);

  console.log(`✔ 10 pagos registrados y series sincronizadas (T001:${tSeq}, B001:${bSeq}, F001:${fSeq})`);
  console.log("🎉 ¡Base de datos poblada con éxito!");
}

main()
  .catch((e) => {
    console.error("❌ Error poblando datos demo:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
