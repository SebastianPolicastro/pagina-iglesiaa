import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { login } from "@/lib/auth";
import { clearLoginFailures, loginBlocked, recordLoginFailure } from "@/lib/login-guard";
import { emailSchema, passwordSchema } from "@/lib/schemas.mjs";
import PasswordInput from "@/app/PasswordInput";
const DUMMY_HASH = "$2b$12$l9PCwpPGFbDnZDtd6/0BPeZm//7ntev8whEryNng1SF3rinIa0Hkm";
async function entrar(f: FormData) {
  "use server";
  const ev = f.get("email"), pv = f.get("password");
  const parsedEmail = emailSchema.safeParse(typeof ev === "string" ? ev : "");
  const email = parsedEmail.success ? parsedEmail.data : "";
  const parsedPassword = passwordSchema.safeParse(typeof pv === "string" ? pv : "");
  const password = parsedPassword.success ? parsedPassword.data : "";
  if (!email || !password || await loginBlocked("admin", email)) redirect("/admin/login?error=1");
  const user = await db.admin.findUnique({ where: { email } });
  const matches = await bcrypt.compare(password, user?.hash ?? DUMMY_HASH);
  if (!user || !matches) {
    await recordLoginFailure("admin", email);
    redirect("/admin/login?error=1");
  }
  await clearLoginFailures("admin", email);
  await login(user.id);
  redirect("/admin");
}
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <section><form className="in angosto login-card" action={entrar}><h1>Gestión</h1><p>Ingresá con tu usuario y contraseña.</p>
    {(await searchParams).error && <p role="alert">Email o contraseña incorrectos.</p>}
    <label>Email<input name="email" type="email" autoComplete="username" maxLength={254} required /></label>
    <label htmlFor="admin-password">Contraseña</label><PasswordInput id="admin-password" name="password" autoComplete="current-password" minLength={12} maxLength={72} required />
    <button className="btn">Ingresar</button></form></section>;
}
