import { redirect } from "next/navigation";
import { login } from "@/lib/auth";
async function entrar(f: FormData) {
  "use server";
  const clave = process.env.LIDERES_CLAVE;
  if (!clave || f.get("clave") !== clave) redirect("/lideres?error=1");
  await login("lideres", "lider");
  redirect("/capacitaciones/lideres");
}
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <section><form className="in angosto" action={entrar}><h1>Acceso para líderes</h1>
    {(await searchParams).error && <p>La clave no es correcta.</p>}
    <input name="clave" type="password" placeholder="Clave de líderes" required />
    <button className="btn">Ingresar</button></form></section>;
}
