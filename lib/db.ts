import { PrismaClient } from "@prisma/client";
const g = globalThis as unknown as { db?: PrismaClient };
export const db = (g.db ??= new PrismaClient());
export const fecha = (d: Date) => d.toLocaleString("es-AR", { dateStyle: "long", timeStyle: "short", timeZone: "America/Argentina/Buenos_Aires" });
