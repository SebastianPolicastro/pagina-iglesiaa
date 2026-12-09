import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { login } from "@/lib/auth";
async function entrar(f: FormData) {
  "use server";
  const user = await db.admin.findUnique({ where: { email: String(f.get("email")).toLowerCase() } });
  if (!user || !(await bcrypt.compare(String(f.get("password")), user.hash))) redirect("/admin/login?error=1");
  await login(user.id);
  redirect("/admin");
}
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <section><form className="in angosto" action={entrar}><h1>Ingreso de administradores</h1>
    {(await searchParams).error && <p>Email o contraseña incorrectos.</p>}
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" placeholder="Contraseña" required />
    <button className="btn">Ingresar</button></form></section>;
}
