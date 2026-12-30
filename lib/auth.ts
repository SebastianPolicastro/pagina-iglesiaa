import { SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { db } from "@/lib/db";
import { key, leerToken, sesionActiva, type Rol } from "@/lib/sesion";
export async function login(id: string, role: Rol) {
  const sessionId = randomUUID();
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  // A la vez, para no sumar esperas: se crea la sesión y, en Gestión, se cierran las anteriores de esa cuenta (nunca la nueva).
  // La clave de líderes es compartida: ahí cerrar las anteriores sacaría a las demás personas.
  await Promise.all([
    role === "admin" && db.authSession.updateMany({ where: { subject: id, role, revokedAt: null, id: { not: sessionId } }, data: { revokedAt: new Date() } }),
    db.authSession.create({ data: { id: sessionId, subject: id, role, expiresAt } }),
  ]);
  const token = await new SignJWT({ role }).setProtectedHeader({ alg: "HS256" })
    .setJti(sessionId).setSubject(id).setExpirationTime("8h").sign(key());
  const jar = await cookies();
  if (role === "admin") jar.set("paso", "", { ...PASO, maxAge: 0 });
  jar.set(role, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 28800 });
}
// Entre la contraseña y el código: dice quién es, pero no abre nada. Vence a los cinco minutos.
const PASO = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/admin/login", maxAge: 300 } as const;
export async function pedirCodigo(id: string) {
  const token = await new SignJWT({ role: "paso" }).setProtectedHeader({ alg: "HS256" }).setSubject(id).setExpirationTime("5m").sign(key());
  (await cookies()).set("paso", token, PASO);
}
export async function quienPideCodigo() {
  const token = (await cookies()).get("paso")?.value, payload = token ? await leerToken(token) : null;
  return payload?.role === "paso" && payload.sub ? payload.sub : null;
}
const tiene = async (role: Rol) => sesionActiva((await cookies()).get(role)?.value, role);
export async function revokeCurrentSession(role: Rol) {
  const jar = await cookies(), token = jar.get(role)?.value;
  const payload = token ? await leerToken(token) : null;
  if (payload?.jti) await db.authSession.updateMany({ where: { id: payload.jti, revokedAt: null }, data: { revokedAt: new Date() } });
  jar.delete(role);
}
// Quien la use tiene que haber llamado antes a requireAdmin.
export const activeSessions = () => db.authSession.findMany({ where: { revokedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" }, take: 100, select: { id: true, subject: true, role: true, createdAt: true, expiresAt: true } });
export const isAdmin = async () => !!(await tiene("admin"));
// Quién está en Gestión, o null. Para acciones que avisan en la pantalla en vez de mandar al ingreso y perder lo cargado.
export const adminActual = () => tiene("admin");
// De qué buffet es ayudante, o null. No alcanza para dejar pasar: hay que ver que siga abierto (ver lib/buffet-acceso).
export const ayudanteActual = () => tiene("buffet");
// Corta si no hay sesión de Gestión. Devuelve quién es, para el registro de cambios.
export async function requireAdmin() { return (await tiene("admin")) ?? redirect("/admin/login"); }
export async function requireArea(area: string) { if (area === "LIDERES" && !(await tiene("lider")) && !(await isAdmin())) redirect("/lideres"); }
