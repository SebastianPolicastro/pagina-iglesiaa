import { jwtVerify } from "jose";
import { db } from "@/lib/db";

export type Rol = "admin" | "lider";
export function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("Falta AUTH_SECRET (32+ caracteres)");
  return new TextEncoder().encode(s);
}
// Verifica la firma de la sesión y que siga activa en la base. No depende de dónde salga la cookie.
export async function sesionActiva(token: string | undefined, role: Rol) {
  if (!token) return false;
  try {
    const payload = (await jwtVerify(token, key())).payload;
    if (payload.role !== role || !payload.jti || !payload.sub) return false;
    const active = await db.authSession.findFirst({ where: { id: payload.jti, subject: payload.sub, role, revokedAt: null, expiresAt: { gt: new Date() } }, select: { id: true } });
    return !!active;
  } catch { return false; }
}
