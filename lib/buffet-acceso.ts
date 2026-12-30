import { createHmac, timingSafeEqual } from "node:crypto";
import { adminActual, ayudanteActual } from "@/lib/auth";
import { quedoAbierto } from "@/lib/buffet.mjs";
import { db } from "@/lib/db";

// Quién puede atender el buffet: una cuenta de Gestión, o alguien que entró con el código del buffet abierto.
// El ayudante no tiene cuenta ni contraseña, y no abre nada más de Gestión. Al cerrar el buffet deja de poder entrar.
export const AYUDANTE = "ayudante";
export async function quienAtiende(): Promise<{ id: string; admin: boolean } | null> {
  const id = await adminActual();
  if (id) return { id, admin: true };
  const dayId = await ayudanteActual();
  return dayId && await db.buffetDay.count({ where: { id: dayId, open: true } }) ? { id: AYUDANTE, admin: false } : null;
}

// El código no se guarda: se calcula con la clave secreta del sitio, así que no se puede inventar ni sacar de la base.
const firma = (d: { id: string; openedAt: Date }) => createHmac("sha256", process.env.AUTH_SECRET!).update(`buffet:${d.id}:${d.openedAt.getTime()}`).digest("base64url").slice(0, 22);
export const codigoPara = async (id: string) => `${id}.${firma(await db.buffetDay.findUniqueOrThrow({ where: { id }, select: { id: true, openedAt: true } }))}`;
// Devuelve de qué buffet es el código, o null si no vale, si ese buffet ya cerró o si quedó abierto de otro día.
export async function buffetDelCodigo(codigo: unknown) {
  const [, id, dada] = (typeof codigo === "string" && /^([\w-]{1,64})\.([\w-]{22})$/.exec(codigo)) || [];
  if (!id) return null;
  const d = await db.buffetDay.findUnique({ where: { id }, select: { id: true, openedAt: true, open: true } });
  return d?.open && !quedoAbierto(d.openedAt) && timingSafeEqual(Buffer.from(dada), Buffer.from(firma(d))) ? d.id : null;
}
