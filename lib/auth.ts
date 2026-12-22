import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("Falta AUTH_SECRET (32+ caracteres)");
  return new TextEncoder().encode(s);
}
type Rol = "admin" | "lider";
export async function login(id: string, role: Rol = "admin") {
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  // A la vez, para no sumar esperas: se cierran las sesiones anteriores (nunca la nueva) y se crea esta.
  await Promise.all([
    db.authSession.updateMany({ where: { subject: id, role, revokedAt: null, id: { not: sessionId } }, data: { revokedAt: new Date() } }),
    db.authSession.create({ data: { id: sessionId, subject: id, role, expiresAt } }),
  ]);
  const token = await new SignJWT({ role }).setProtectedHeader({ alg: "HS256" })
    .setJti(sessionId).setSubject(id).setExpirationTime("8h").sign(key());
  (await cookies()).set(role, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 28800 });
}
async function tiene(role: Rol) {
  const token = (await cookies()).get(role)?.value;
  try {
    const payload = (await jwtVerify(token ?? "", key())).payload;
    if (payload.role !== role || !payload.jti || !payload.sub) return false;
    const active = await db.authSession.findFirst({ where: { id: payload.jti, subject: payload.sub, role, revokedAt: null, expiresAt: { gt: new Date() } }, select: { id: true } });
    return !!active;
  } catch { return false; }
}
export async function revokeCurrentSession(role: Rol) {
  const jar = await cookies(), token = jar.get(role)?.value;
  if (token) {
    try {
      const { payload } = await jwtVerify(token, key());
      if (payload.jti) await db.authSession.updateMany({ where: { id: payload.jti, revokedAt: null }, data: { revokedAt: new Date() } });
    } catch { /* Expired or invalid tokens cannot grant access; cookie is still cleared. */ }
  }
  jar.delete(role);
}
export async function activeSessions() {
  const token = (await cookies()).get("admin")?.value;
  if (!token) return [];
  try {
    const { payload } = await jwtVerify(token, key());
    if (payload.role !== "admin" || !payload.sub) return [];
    return db.authSession.findMany({ where: { revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" }, take: 100, select: { id: true, subject: true, role: true, createdAt: true, expiresAt: true } });
  } catch { return []; }
}
export const isAdmin = () => tiene("admin");
export const veLideres = async () => (await tiene("lider")) || (await isAdmin());
export async function requireAdmin() { if (!(await isAdmin())) redirect("/admin/login"); }
export async function requireArea(area: string) { if (area === "LIDERES" && !(await veLideres())) redirect("/lideres"); }
