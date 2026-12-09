import { PrismaClient } from "@prisma/client";
for (const name of ["DATABASE_URL", "AUTH_SECRET"]) {
  if (!process.env[name]?.trim()) throw new Error(`Falta configurar la variable obligatoria ${name}.`);
}
if (process.env.AUTH_SECRET!.length < 32) throw new Error("AUTH_SECRET debe tener al menos 32 caracteres aleatorios.");
const g = globalThis as unknown as { db?: PrismaClient };
export const db = (g.db ??= new PrismaClient());
export const fecha = (d: Date) => d.toLocaleString("es-AR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });
