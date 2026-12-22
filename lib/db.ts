import { PrismaClient } from "@prisma/client";
import { after } from "next/server";
for (const name of ["DATABASE_URL", "AUTH_SECRET"]) {
  if (!process.env[name]?.trim()) throw new Error(`Falta configurar la variable obligatoria ${name}.`);
}
if (process.env.AUTH_SECRET!.length < 32) throw new Error("AUTH_SECRET debe tener al menos 32 caracteres aleatorios.");
const g = globalThis as unknown as { db?: PrismaClient };
export const db = (g.db ??= new PrismaClient());
// La base se duerme si nadie la usa. Se la despierta al abrir un ingreso, mientras la persona escribe su clave.
export const despertar = () => after(() => db.$queryRaw`SELECT 1`.then(() => undefined, () => undefined));
