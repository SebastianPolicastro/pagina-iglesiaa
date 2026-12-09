import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error("Falta AUTH_SECRET (32+ caracteres)");
  return new TextEncoder().encode(s);
}
type Rol = "admin" | "lider";
export async function login(id: string, role: Rol = "admin") {
  const token = await new SignJWT({ role }).setProtectedHeader({ alg: "HS256" })
    .setSubject(id).setExpirationTime("8h").sign(key());
  (await cookies()).set(role, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 28800 });
}
async function tiene(role: Rol) {
  const token = (await cookies()).get(role)?.value;
  try { return (await jwtVerify(token ?? "", key())).payload.role === role; } catch { return false; }
}
export const isAdmin = () => tiene("admin");
export const veLideres = async () => (await tiene("lider")) || (await isAdmin());
export async function requireAdmin() { if (!(await isAdmin())) redirect("/admin/login"); }
export async function requireArea(area: string) { if (area === "LIDERES" && !(await veLideres())) redirect("/lideres"); }
