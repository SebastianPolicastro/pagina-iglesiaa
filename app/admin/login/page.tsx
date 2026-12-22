import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db, despertar } from "@/lib/db";
import { login } from "@/lib/auth";
import { clearLoginFailures, loginBlocked, recordLoginFailure } from "@/lib/login-guard";
import { emailSchema, passwordSchema } from "@/lib/schemas.mjs";
import PasswordInput from "@/app/PasswordInput";
import Acceso from "@/app/ui/Acceso";
import BotonEnviar from "@/app/ui/BotonEnviar";
import { Aviso } from "@/app/ui/Mensajes";
export const metadata = { title: "Ingresar a Gestión" };
const DUMMY_HASH = "$2b$12$l9PCwpPGFbDnZDtd6/0BPeZm//7ntev8whEryNng1SF3rinIa0Hkm";
async function entrar(f: FormData) {
  "use server";
  const ev = f.get("email"), pv = f.get("password");
  const parsedEmail = emailSchema.safeParse(typeof ev === "string" ? ev : "");
  const email = parsedEmail.success ? parsedEmail.data : "";
  const parsedPassword = passwordSchema.safeParse(typeof pv === "string" ? pv : "");
  const password = parsedPassword.success ? parsedPassword.data : "";
  if (!email || !password ) redirect("/admin/login?error=1");
  const [blocked, user] = await Promise.all([loginBlocked("admin", email), db.admin.findUnique({ where: { email } })]);
  if (blocked) redirect("/admin/login?error=1");
  const matches = await bcrypt.compare(password, user?.hash ?? DUMMY_HASH);
  if (!user || !matches) {
    await recordLoginFailure("admin", email);
    redirect("/admin/login?error=1");
  }
  await Promise.all([clearLoginFailures("admin", email), login(user.id)]);
  redirect("/admin");
}
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  despertar();
  return <Acceso titulo="Gestión" bajada="Ingresá con tu usuario y contraseña."><form className="formulario" action={entrar}>
    {error && <Aviso id="admin-error" tono="error">Email o contraseña incorrectos.</Aviso>}
    <div className="campo"><label htmlFor="admin-email">Email</label><input id="admin-email" name="email" type="email" autoComplete="username" maxLength={254} required aria-invalid={error ? true : undefined} aria-describedby={error ? "admin-error" : undefined} autoFocus={!!error} /></div>
    <div className="campo"><label htmlFor="admin-password">Contraseña</label><PasswordInput id="admin-password" name="password" autoComplete="current-password" minLength={12} maxLength={72} required /></div>
    <BotonEnviar enviando="Ingresando…">Ingresar</BotonEnviar></form></Acceso>;
}
