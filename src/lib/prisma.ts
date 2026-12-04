import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  adapter: PrismaPg | undefined;
};

const rawConnectionString = `${process.env.DATABASE_URL ?? ""}`;
const isRemoteDb =
  rawConnectionString.includes("supabase.com") ||
  rawConnectionString.includes("supabase.co") ||
  rawConnectionString.includes("sslmode=");

// Evitar que pg-connection-string trate sslmode=require como verify-full contra Supavisor
const cleanConnectionString = isRemoteDb
  ? rawConnectionString
      .replace(/([?&])sslmode=[^&]*/gi, "$1")
      .replace(/[?&]$/, "")
      .replace(/\?&/, "?")
  : rawConnectionString;

const adapter =
  globalForPrisma.adapter ??
  new PrismaPg({
    connectionString: cleanConnectionString,
    ...(isRemoteDb ? { ssl: { rejectUnauthorized: false } } : {}),
  });

export const prisma = globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.adapter = adapter;
}
