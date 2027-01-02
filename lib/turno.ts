import { cookies } from "next/headers";
import type { Pregunta } from "@/lib/examen.mjs";
import { db } from "@/lib/db";

// Quién está rindiendo. El código es la llave: queda en este navegador para seguir si se recarga la página, y en otro se sigue volviendo a escribirlo.
const COOKIE = "examen";
export const recordarTurno = async (codigo: string) => { (await cookies()).set(COOKIE, codigo, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/examen", maxAge: 86400 }); };
export const olvidarTurno = async () => { (await cookies()).set(COOKIE, "", { path: "/examen", maxAge: 0 }); };
export async function turnoActual() {
  const code = (await cookies()).get(COOKIE)?.value;
  return code && code.length <= 20 ? db.examTurn.findUnique({ where: { code }, include: { exam: true } }) : null;
}
export const preguntasDe = (x: { questions: unknown }) => (x.questions ?? []) as Pregunta[];
