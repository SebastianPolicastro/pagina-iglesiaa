import { jwtVerify } from "jose";
import { db } from "@/lib/db";

// "buffet": quien ayuda en el buffet. Su sesión es de un solo día de buffet (ver lib/buffet-acceso).
export type Rol = "admin" | "lider" | "buffet";
export function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("Falta AUTH_SECRET (32+ caracteres)");
  return new TextEncoder().encode(s);
}
// Datos firmados de la sesión, o null si la firma no es válida o venció.
export const leerToken = (token: string) => jwtVerify(token, key(), { algorithms: ["HS256"] }).then(({ payload }) => payload, () => null);
// Verifica la firma y que la sesión siga activa en la base. Devuelve de quién es, o null.
// Si la base no responde, el error sigue de largo: la persona ve un aviso y no parece que su sesión se cerró.
export async function sesionActiva(token: string | undefined, role: Rol) {
  const payload = token ? await leerToken(token) : null;
  if (payload?.role !== role || !payload.jti || !payload.sub) return null;
  const activa = await db.authSession.findFirst({ where: { id: payload.jti, subject: payload.sub, role, revokedAt: null, expiresAt: { gt: new Date() } }, select: { subject: true } });
  return activa?.subject ?? null;
}
