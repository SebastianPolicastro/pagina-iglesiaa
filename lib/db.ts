import { Prisma, PrismaClient } from "@prisma/client";
import { after } from "next/server";
for (const name of ["DATABASE_URL", "AUTH_SECRET"]) {
  if (!process.env[name]?.trim()) throw new Error(`Falta configurar la variable obligatoria ${name}.`);
}
if (process.env.AUTH_SECRET!.length < 32) throw new Error("AUTH_SECRET debe tener al menos 32 caracteres aleatorios.");

// La base se duerme si nadie la usa y a veces tarda en despertar: sin esto, esa primera visita veía una página de error.
// Se reintenta solo cuando no se llegó a conectar: como el pedido nunca salió, no hay riesgo de guardar algo dos veces.
const ESPERAS = [300, 700, 1500, 2500];
const sinConexion = (e: unknown) => e instanceof Prisma.PrismaClientInitializationError || (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P1001");
const crear = () => new PrismaClient().$extends({ query: { async $allOperations({ args, query }) {
  for (const espera of ESPERAS) {
    try { return await query(args); }
    catch (e) { if (!sinConexion(e)) throw e; await new Promise(r => setTimeout(r, espera)); }
  }
  return query(args);
} } }) as unknown as PrismaClient;

const g = globalThis as unknown as { db?: PrismaClient };
export const db = (g.db ??= crear());
// Se la despierta al abrir un ingreso, mientras la persona escribe su clave.
export const despertar = () => after(() => db.$queryRaw`SELECT 1`.then(() => undefined, () => undefined));
