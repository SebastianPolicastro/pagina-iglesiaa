import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { after } from "next/server";
import { Prisma } from "@prisma/client";
import { borrarPedidosViejos } from "@/lib/buffet-abierto";
import { db } from "@/lib/db";
import { vaciarVencidos } from "@/lib/papelera";

// Intentos permitidos cada 15 minutos. Un ingreso correcto vuelve a cero los contadores.
const LIMITES: Record<Tipo, { conexion: number; ambos: number }> = {
  admin: { conexion: 10, ambos: 5 }, lider: { conexion: 10, ambos: 5 },
  // En la iglesia rinden muchos a la vez con el mismo wifi, que es una sola conexión. Acertar un código al azar sigue siendo imposible: hay 887 millones.
  examen: { conexion: 200, ambos: 200 },
};
// Tope por cuenta, sumando todas las conexiones. La de líderes la comparten todos: con un tope bajo, cualquiera podía dejarlos afuera desde unas pocas conexiones.
const LIMITE_CUENTA: Record<Tipo, number> = { admin: 30, lider: 300, examen: 3000 };
const RETENCION_MS = 90 * 24 * 60 * 60 * 1000;
type Tipo = "admin" | "lider" | "examen";
let ultimaLimpieza = 0;

// Se guarda una huella con clave secreta: con la base sola no se puede averiguar la dirección de internet ni el email.
const huella = (texto: string) => createHmac("sha256", process.env.AUTH_SECRET!).update(texto).digest("hex");
async function claves(tipo: Tipo, cuenta: string) {
  const h = await headers();
  const ip = (h.get("x-vercel-forwarded-for") ?? h.get("x-forwarded-for") ?? "").split(",")[0].trim();
  return {
    cuenta: { key: huella(`${tipo}:account:${cuenta}`), limite: LIMITE_CUENTA[tipo] },
    conexion: ip ? [{ key: huella(`${tipo}:ip:${ip}`), limite: LIMITES[tipo].conexion }, { key: huella(`${tipo}:pair:${ip}:${cuenta}`), limite: LIMITES[tipo].ambos }] : [],
  };
}

// Se hace después de responder: quien ingresa no espera la limpieza.
function limpiar() {
  if (Date.now() - ultimaLimpieza < 12 * 60 * 60 * 1000) return;
  ultimaLimpieza = Date.now();
  const lt = new Date(Date.now() - RETENCION_MS);
  after(() => Promise.all([
    db.loginFailure.deleteMany({ where: { createdAt: { lt } } }),
    db.loginAttempt.deleteMany({ where: { updatedAt: { lt } } }),
    db.authSession.deleteMany({ where: { expiresAt: { lt } } }),
    borrarPedidosViejos(),
    vaciarVencidos(),
  ]).catch(error => console.error("No se pudo limpiar lo vencido", error)));
}

// Suma el intento y lee el total en un solo paso: aunque lleguen muchos a la vez, ninguno se escapa de la cuenta.
async function sumar(lista: { key: string; limite: number }[]) {
  if (!lista.length) return true;
  const ahora = Prisma.sql`(now() AT TIME ZONE 'UTC')`, vencida = Prisma.sql`a."windowStartedAt" <= ${ahora} - interval '15 minutes'`;
  const filas = await db.$queryRaw<{ key: string; count: number }[]>`
    INSERT INTO "LoginAttempt" AS a ("key", "count", "windowStartedAt", "updatedAt")
    VALUES ${Prisma.join(lista.map(({ key }) => Prisma.sql`(${key}, 1, ${ahora}, ${ahora})`))}
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN ${vencida} THEN 1 ELSE a."count" + 1 END,
      "windowStartedAt" = CASE WHEN ${vencida} THEN ${ahora} ELSE a."windowStartedAt" END,
      "updatedAt" = ${ahora}
    RETURNING "key", "count"`;
  return lista.every(({ key, limite }) => (filas.find(f => f.key === key)?.count ?? Infinity) <= limite);
}

// Llamar antes de comparar la clave. Devuelve false si hay que esperar.
// Una conexión ya frenada no suma a la cuenta: así una sola persona no puede dejar afuera a todas.
export async function puedeIntentar(tipo: Tipo, cuenta: string) {
  limpiar();
  const c = await claves(tipo, cuenta);
  return (await sumar(c.conexion)) && (await sumar([c.cuenta]));
}

export async function olvidarIntentos(tipo: Tipo, cuenta: string) {
  const c = await claves(tipo, cuenta);
  await db.loginAttempt.deleteMany({ where: { key: { in: [c.cuenta, ...c.conexion].map(({ key }) => key) } } });
}
