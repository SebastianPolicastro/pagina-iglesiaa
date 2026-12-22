import { redirect } from "next/navigation";
import { login } from "@/lib/auth";
import { despertar } from "@/lib/db";
import { createHash, timingSafeEqual } from "node:crypto";
import { clearLoginFailures, loginBlocked, recordLoginFailure } from "@/lib/login-guard";
import PasswordInput from "@/app/PasswordInput";
import Acceso from "@/app/ui/Acceso";
import BotonEnviar from "@/app/ui/BotonEnviar";
import { Aviso } from "@/app/ui/Mensajes";
export const metadata = { title: "Acceso para líderes" };
async function entrar(f: FormData) {
  "use server";
  const configured = process.env.LIDERES_CLAVE ?? "";
  const raw = f.get("clave"), value = typeof raw === "string" && new TextEncoder().encode(raw).length <= 1024 ? raw : "";
  const account = "shared";
  if (await loginBlocked("lider", account)) redirect("/lideres?error=1");
  const equal = timingSafeEqual(createHash("sha256").update(value).digest(), createHash("sha256").update(configured).digest());
  if (!configured || !equal) {
    await recordLoginFailure("lider", account);
    redirect("/lideres?error=1");
  }
  await Promise.all([clearLoginFailures("lider", account), login("lideres", "lider")]);
  redirect("/capacitaciones/lideres");
}
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!process.env.LIDERES_CLAVE) return <Acceso titulo="Acceso no disponible" bajada="El acceso para líderes necesita configuración." />;
  const { error } = await searchParams;
  despertar();
  return <Acceso titulo="Acceso para líderes"><form className="formulario" action={entrar}>
    {error && <Aviso id="leaders-error" tono="error">La clave no es correcta.</Aviso>}
    <div className="campo"><label htmlFor="leaders-password">Clave de líderes</label><PasswordInput id="leaders-password" name="clave" autoComplete="current-password" maxLength={1024} required aria-invalid={error ? true : undefined} aria-describedby={error ? "leaders-error" : undefined} autoFocus={!!error} /></div>
    <BotonEnviar enviando="Ingresando…">Ingresar</BotonEnviar></form></Acceso>;
}
