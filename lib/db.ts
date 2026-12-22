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
const ZONA = "America/Argentina/Buenos_Aires";
export const fecha = (d: Date) => d.toLocaleString("es-AR", { dateStyle: "long", timeStyle: "short", hourCycle: "h23", timeZone: ZONA });
export const fechaBreve = (d: Date) => d.toLocaleString("es-AR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: ZONA });
export const hora = (d: Date) => d.toLocaleTimeString("es-AR", { timeStyle: "short", hourCycle: "h23", timeZone: ZONA });
