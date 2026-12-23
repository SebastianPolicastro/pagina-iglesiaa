import { redirect } from "next/navigation";
import { login } from "@/lib/auth";
import { despertar } from "@/lib/db";
import { createHash, timingSafeEqual } from "node:crypto";
import { olvidarIntentos, puedeIntentar } from "@/lib/login-guard";
import PasswordInput from "@/app/PasswordInput";
import Acceso from "@/app/ui/Acceso";
import BotonEnviar from "@/app/ui/BotonEnviar";
import { Aviso, ESPERA } from "@/app/ui/Mensajes";
export const metadata = { title: "Acceso para líderes", robots: { index: false } };
async function entrar(f: FormData) {
  "use server";
  const configured = process.env.LIDERES_CLAVE ?? "";
  const raw = f.get("clave"), value = typeof raw === "string" && new TextEncoder().encode(raw).length <= 1024 ? raw : "";
  const account = "shared";
  if (!(await puedeIntentar("lider", account))) redirect("/lideres?error=espera");
  // Da igual con mayúsculas o minúsculas: los celulares suelen poner la primera letra en mayúscula.
  const huella = (clave: string) => createHash("sha256").update(clave.toLowerCase()).digest();
  const equal = timingSafeEqual(huella(value), huella(configured));
  if (!configured || !equal) redirect("/lideres?error=1");
  await Promise.all([olvidarIntentos("lider", account), login("lideres", "lider")]);
  redirect("/capacitaciones/lideres");
}
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!process.env.LIDERES_CLAVE) return <Acceso titulo="Acceso no disponible" bajada="El acceso para líderes necesita configuración." />;
  const { error } = await searchParams;
  despertar();
  return <Acceso titulo="Acceso para líderes"><form className="formulario" action={entrar}>
    {error && <Aviso id="leaders-error" tono="error">{error === "espera" ? ESPERA : "La clave no es correcta. Revisala y probá de nuevo."}</Aviso>}
    <div className="campo"><label htmlFor="leaders-password">Clave de líderes</label><PasswordInput id="leaders-password" name="clave" autoComplete="current-password" autoCapitalize="none" maxLength={1024} required aria-invalid={error ? true : undefined} aria-describedby={error ? "leaders-error" : undefined} autoFocus={!!error} /></div>
    <BotonEnviar enviando="Ingresando…">Ingresar</BotonEnviar></form></Acceso>;
}
