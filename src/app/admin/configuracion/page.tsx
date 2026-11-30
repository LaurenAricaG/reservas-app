import HotelConfigManagement from "@/components/config";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { hasPermission } from "@/utils/permissions.utils";
import type {
  SerializedHotelConfig,
  SerializedReceiptSeries,
} from "@/types/config";

export default async function ConfiguracionPage() {
  const session = await auth();
  const permissions = session?.user?.permissions ?? [];

  if (
    !hasPermission(
      permissions,
      ["config:read", "config:manage", "users:manage"],
      session?.user?.role,
    )
  ) {
    redirect("/admin");
  }

  const [configDb, seriesDb] = await Promise.all([
    prisma.hotelConfig.upsert({
      where: { id: 1 },
      update: {},
      create: {
        id: 1,
        name: "Hotel Party",
        checkInTime: "14:00",
        checkOutTime: "12:00",
      },
    }),
    prisma.receiptSeries.findMany({
      orderBy: { id: "asc" },
    }),
  ]);

  const initialConfig: SerializedHotelConfig = {
    id: configDb.id,
    name: configDb.name,
    description: configDb.description,
    ruc: configDb.ruc,
    address: configDb.address,
    phone: configDb.phone,
    whatsapp: configDb.whatsapp,
    email: configDb.email,
    checkInTime: configDb.checkInTime,
    checkOutTime: configDb.checkOutTime,
    logoUrl: configDb.logoUrl,
    updatedAt: configDb.updatedAt.toISOString(),
  };

  const receiptSeries: SerializedReceiptSeries[] = seriesDb.map((s) => ({
    id: s.id,
    receiptType: s.receiptType,
    series: s.series,
    currentNumber: s.currentNumber,
    updatedAt: s.updatedAt.toISOString(),
  }));

  return (
    <HotelConfigManagement
      initialConfig={initialConfig}
      receiptSeries={receiptSeries}
      permissions={permissions}
      userRole={session?.user?.role}
    />
  );
}
