import { prisma } from "../src/lib/prisma";
import { seedBase } from "./seed-base";

async function main() {
  await seedBase();
  console.log("🎉 ¡Siembra BASE completada con éxito!");
}

main()
  .catch((e) => {
    console.error("❌ Error en el Seed base:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
