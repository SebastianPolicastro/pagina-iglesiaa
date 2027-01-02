"use server";
import { randomInt } from "node:crypto";
import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { adminActual, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { MAX_CODIGOS, nuevoCodigo, revisarExamen } from "@/lib/examen.mjs";
import { CONTENIDO } from "@/lib/publico";

const ID = /^[\w-]{1,64}$/, NO_ESTA = "Ese examen ya no existe. Puede que otra persona lo haya eliminado.";
const SIN_SESION = "Se cerró tu sesión. Volvé a entrar en otra pestaña y probá de nuevo acá.";
type Resultado = { error?: string; id?: string };
const esId = (v: unknown): v is string => typeof v === "string" && ID.test(v);

// Devuelven el error en lugar de cambiar de página: así no se pierde un examen a medio cargar.
export async function guardarExamen(id: string | null, datos: unknown): Promise<Resultado> {
  const actorId = await adminActual();
  if (!actorId) return { error: SIN_SESION };
  const r = revisarExamen(datos);
  if ("error" in r) return r;
  if (id !== null && !esId(id)) return { error: NO_ESTA };
  const data = { ...r.examen, questions: r.examen.questions as Prisma.InputJsonValue };
  const guardado = await db.$transaction(async tx => {
    if (id && !(await tx.exam.updateMany({ where: { id }, data })).count) return null;
    const entityId = id ?? (await tx.exam.create({ data })).id;
    await tx.auditLog.create({ data: { actorId, action: id ? "update" : "create", entity: "examen", entityId } });
    return entityId;
  });
  if (!guardado) return { error: NO_ESTA };
  updateTag(CONTENIDO);
  revalidatePath("/admin/examenes", "layout");
  return { id: guardado };
}
export async function crearCodigos(examId: string, cuantos: number): Promise<Resultado> {
  const actorId = await adminActual();
  if (!actorId) return { error: SIN_SESION };
  if (!Number.isInteger(cuantos) || cuantos < 1 || cuantos > MAX_CODIGOS) return { error: `Se pueden crear de 1 a ${MAX_CODIGOS} códigos por vez.` };
  if (!esId(examId) || !(await db.exam.count({ where: { id: examId } }))) return { error: NO_ESTA };
  await db.$transaction([
    db.examTurn.createMany({ data: Array.from({ length: cuantos }, () => ({ examId, code: nuevoCodigo(n => randomInt(n)) })) }),
    db.auditLog.create({ data: { actorId, action: "create", entity: "codigos", entityId: examId } }),
  ]);
  revalidatePath(`/admin/examenes/${examId}`);
  return {};
}
export async function marcarMandado(id: string): Promise<Resultado> {
  if (!(await adminActual())) return { error: SIN_SESION };
  if (esId(id)) await db.examTurn.updateMany({ where: { id, sentAt: null }, data: { sentAt: new Date() } });
  revalidatePath("/admin/examenes/[id]", "page");
  return {};
}
export async function borrarTurno(id: string) {
  const actorId = await requireAdmin();
  const t = esId(id) ? await db.examTurn.findUnique({ where: { id }, select: { examId: true } }) : null;
  if (!t) redirect("/admin/examenes?error=falta");
  await db.$transaction([
    db.examTurn.deleteMany({ where: { id } }),
    db.auditLog.create({ data: { actorId, action: "delete", entity: "codigos", entityId: t.examId } }),
  ]);
  redirect(`/admin/examenes/${t.examId}`);
}
