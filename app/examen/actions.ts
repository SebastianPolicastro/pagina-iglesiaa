"use server";
import { randomInt } from "node:crypto";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { ESPERA } from "@/app/ui/Mensajes";
import { db } from "@/lib/db";
import { armar, limpiarCodigo } from "@/lib/examen.mjs";
import { puedeIntentar } from "@/lib/login-guard";
import { olvidarTurno, preguntasDe, recordarTurno, turnoActual } from "@/lib/turno";

export async function entrar(nombre: string, codigo: string): Promise<{ error?: string }> {
  const name = typeof nombre === "string" ? nombre.trim().replace(/\s+/g, " ") : "", code = limpiarCodigo(codigo);
  if (!name || name.length > 80) return { error: "Escribí tu nombre y apellido." };
  if (!(await puedeIntentar("examen", "codigos"))) return { error: ESPERA };
  const turno = await db.examTurn.findUnique({ where: { code }, select: { id: true } });
  if (!turno) return { error: "Ese código no existe. Revisalo y probá de nuevo." };
  // El nombre queda fijo desde que empieza: quien vuelve a entrar sigue con el que puso.
  await db.examTurn.updateMany({ where: { id: turno.id, startedAt: null }, data: { name } });
  await recordarTurno(code);
  return {};
}
// Recién acá se eligen las preguntas y empieza a correr el tiempo. Si se toca dos veces, vale la primera.
export async function empezar() {
  const t = await turnoActual();
  if (t && t.name && !t.startedAt) {
    const questions = armar(preguntasDe(t.exam), t.exam.ask, n => randomInt(n)), ahora = Date.now();
    await db.examTurn.updateMany({ where: { id: t.id, startedAt: null }, data: { questions: questions as Prisma.InputJsonValue, answers: questions.map(() => -1), startedAt: new Date(ahora), deadline: new Date(ahora + t.exam.minutes * 60_000) } });
  }
  redirect("/examen");
}
export async function salirDelExamen() { await olvidarTurno(); redirect("/examen"); }
