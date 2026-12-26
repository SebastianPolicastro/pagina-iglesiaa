import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db, despertar } from "@/lib/db";
import { login, pedirCodigo, quienPideCodigo } from "@/lib/auth";
import { codigoCorrecto, limpio } from "@/lib/verificacion";
import CampoCodigo from "../verificacion/CampoCodigo";
import { olvidarIntentos, puedeIntentar } from "@/lib/login-guard";
import { emailSchema, passwordSchema } from "@/lib/schemas.mjs";
import PasswordInput from "@/app/PasswordInput";
import Acceso from "@/app/ui/Acceso";
import BotonEnviar from "@/app/ui/BotonEnviar";
import { Aviso, ESPERA } from "@/app/ui/Mensajes";
export const metadata = { title: "Ingresar a Gestión", robots: { index: false } };
const DUMMY_HASH = "$2b$12$l9PCwpPGFbDnZDtd6/0BPeZm//7ntev8whEryNng1SF3rinIa0Hkm";
async function entrar(f: FormData) {
  "use server";
  const ev = f.get("email"), pv = f.get("password");
  const parsedEmail = emailSchema.safeParse(typeof ev === "string" ? ev : "");
  const email = parsedEmail.success ? parsedEmail.data : "";
  const parsedPassword = passwordSchema.safeParse(typeof pv === "string" ? pv : "");
  const password = parsedPassword.success ? parsedPassword.data : "";
  if (!email || !password) redirect("/admin/login?error=1");
  const [puede, user] = await Promise.all([puedeIntentar("admin", email), db.admin.findUnique({ where: { email } })]);
  if (!puede) redirect("/admin/login?error=espera");
  const matches = await bcrypt.compare(password, user?.hash ?? DUMMY_HASH);
  if (!user || !matches) redirect("/admin/login?error=1");
  if (user.totp) { await pedirCodigo(user.id); redirect("/admin/login?paso=codigo"); }
  await Promise.all([olvidarIntentos("admin", email), login(user.id, "admin")]);
  redirect("/admin");
}
// Segundo paso, solo para las cuentas que lo activaron. Llega quien ya escribió bien la contraseña hace menos de cinco minutos.
async function entrarConCodigo(f: FormData) {
  "use server";
  const id = await quienPideCodigo();
  if (!id) redirect("/admin/login?error=vencido");
  if (!(await puedeIntentar("admin", `codigo:${id}`))) redirect("/admin/login?paso=codigo&error=espera");
  if (!(await codigoCorrecto(id, limpio(f.get("codigo"))))) redirect("/admin/login?paso=codigo&error=1");
  const user = await db.admin.findUniqueOrThrow({ where: { id } });
  await Promise.all([olvidarIntentos("admin", `codigo:${id}`), olvidarIntentos("admin", user.email), login(id, "admin")]);
  redirect("/admin");
}
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; paso?: string }> }) {
  const { error, paso } = await searchParams;
  despertar();
  if (paso === "codigo") return <Acceso titulo="Gestión" bajada="Escribí el código que muestra la app de tu teléfono."><form className="formulario" action={entrarConCodigo}>
    {error && <Aviso id="codigo-error" tono="error">{error === "espera" ? ESPERA : "El código no es correcto o ya se usó. Esperá a que cambie y probá con el nuevo."}</Aviso>}
    <CampoCodigo error={!!error} /><BotonEnviar enviando="Ingresando…">Ingresar</BotonEnviar></form></Acceso>;
  return <Acceso titulo="Gestión" bajada="Ingresá con tu usuario y contraseña."><form className="formulario" action={entrar}>
    {error && <Aviso id="admin-error" tono="error">{error === "espera" ? ESPERA : error === "vencido" ? "Pasó mucho tiempo. Volvé a escribir tu contraseña." : "Email o contraseña incorrectos."}</Aviso>}
    <div className="campo"><label htmlFor="admin-email">Email</label><input id="admin-email" name="email" type="email" autoComplete="username" maxLength={254} required aria-invalid={error ? true : undefined} aria-describedby={error ? "admin-error" : undefined} autoFocus={!!error} /></div>
    <div className="campo"><label htmlFor="admin-password">Contraseña</label><PasswordInput id="admin-password" name="password" autoComplete="current-password" minLength={12} maxLength={72} required /></div>
    <BotonEnviar enviando="Ingresando…">Ingresar</BotonEnviar></form></Acceso>;
}
