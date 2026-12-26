"use server";
import { del, get } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma, type Area } from "@prisma/client";
import { db } from "@/lib/db";
import { requireAdmin, revokeCurrentSession } from "@/lib/auth";
import { guardarExamenes } from "@/lib/examenes";
import { announcementSchema, eventSchema, examsSchema, hasPdfSignature, materialEditSchema, materialSchema } from "@/lib/schemas.mjs";
const txt = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" ? v.trim() : ""; };
const ID = /^[\w-]{1,64}$/;
const TIPOS = ["material", "anuncio", "evento"];
type Tx = Prisma.TransactionClient;
const anotar = (tx: Tx, actorId: string, action: string, entity: string, ids: string[]) => tx.auditLog.createMany({ data: ids.map(entityId => ({ actorId, action, entity, entityId })) });
const con = (ruta: string, clave: "ok" | "error", valor: string) => `${ruta}${ruta.includes("?") ? "&" : "?"}${clave}=${encodeURIComponent(valor)}`;
const regreso = (f: FormData) => { const v = txt(f, "volver"); return /^\/admin(\?|$)/.test(v) ? v : "/admin"; };
async function esPdf(pathname: string) {
  const file = await get(pathname, { access: "private" });
  if (!file?.stream) return false;
  const reader = file.stream.getReader();
  try {
    let bytes = new Uint8Array();
    while (bytes.length < 1024) {
      const { value, done } = await reader.read();
      if (value) {
        const combined = new Uint8Array(Math.min(1024, bytes.length + value.length));
        combined.set(bytes);
        combined.set(value.subarray(0, combined.length - bytes.length), bytes.length);
        bytes = combined;
      }
      if (done || !value?.length) break;
    }
    return hasPdfSignature(bytes);
  } finally { await reader.cancel().catch(() => undefined); }
}
// Borra un archivo que no llegó a publicarse. Nunca uno que ya usa un material.
async function descartar(pathname: string) {
  try { if (!(await db.material.count({ where: { url: pathname } }))) await del(pathname); }
  catch (error) { console.error("Quedó un PDF sin usar en el almacenamiento", pathname, error); }
}

export async function guardarPdf(title: string, a: string, pathname: string, exams: string[], description: string) {
  const actorId = await requireAdmin();
  const parsed = materialSchema.safeParse({ title, area: a, pathname, exams, description });
  if (!parsed.success) throw new Error("Datos del material no válidos.");
  const m = parsed.data;
  if (await db.material.count({ where: { url: m.pathname } })) throw new Error("Ese archivo ya está publicado.");
  let valido = false;
  try { valido = await esPdf(m.pathname); } catch (error) { await descartar(m.pathname); throw new Error("No se pudo verificar el archivo.", { cause: error }); }
  if (!valido) { await descartar(m.pathname); throw new Error("El archivo no es un PDF válido."); }
  try {
    await db.$transaction(async (tx) => {
      const material = await tx.material.create({ data: { title: m.title, area: m.area as Area, url: m.pathname, ...guardarExamenes(m.exams), description: m.description || null } });
      await anotar(tx, actorId, "create", "material", [material.id]);
    });
  } catch (error) { await descartar(m.pathname); throw new Error("No se pudo guardar el material.", { cause: error }); }
  revalidatePath("/admin");
}

// Lee y valida un anuncio o un evento. Devuelve null si falta algo.
function leer(tipo: string, f: FormData) {
  const datos = { title: txt(f, "title"), body: txt(f, "body"), start: txt(f, "start"), end: txt(f, "end"), place: txt(f, "place") };
  if (tipo === "anuncio") { const r = announcementSchema.safeParse(datos); return r.success ? { tipo: "anuncio" as const, data: r.data } : null; }
  if (tipo === "evento") { const r = eventSchema.safeParse(datos); return r.success ? { tipo: "evento" as const, data: { title: r.data.title, note: r.data.body, start: r.data.start, end: r.data.end, place: r.data.place || null } } : null; }
  return null;
}
export async function guardar(f: FormData) {
  const actorId = await requireAdmin();
  const nuevo = leer(txt(f, "tipo"), f);
  if (!nuevo) redirect(con(regreso(f), "error", "datos"));
  await db.$transaction(async (tx) => {
    const { id } = nuevo.tipo === "anuncio" ? await tx.post.create({ data: nuevo.data }) : await tx.event.create({ data: nuevo.data });
    await anotar(tx, actorId, "create", nuevo.tipo, [id]);
  });
  redirect(con(regreso(f), "ok", "Guardado"));
}
export async function actualizar(f: FormData) {
  const actorId = await requireAdmin();
  const tipo = txt(f, "tipo"), id = txt(f, "id");
  if (!ID.test(id) || !TIPOS.includes(tipo)) redirect(con("/admin", "error", "falta"));
  const editar = `/admin/editar/${tipo}/${id}`, where = { id };
  let guardarCambios: (tx: Tx) => Promise<unknown>;
  if (tipo === "material") {
    const exams = f.getAll("formUrl"), r = materialEditSchema.safeParse({ title: txt(f, "title"), area: txt(f, "area"), exams, description: txt(f, "description") });
    if (!r.success) redirect(con(editar, "error", examsSchema.safeParse(exams).success ? "datos" : "examen"));
    const { title, area, description } = r.data, examenes = guardarExamenes(r.data.exams);
    guardarCambios = tx => tx.material.update({ where, data: { title, area: area as Area, ...examenes, description: description || null } });
  } else {
    const r = leer(tipo, f);
    if (!r) redirect(con(editar, "error", "datos"));
    guardarCambios = tx => r.tipo === "anuncio" ? tx.post.update({ where, data: r.data }) : tx.event.update({ where, data: r.data });
  }
  let existe = true;
  try { await db.$transaction(async (tx) => { await guardarCambios(tx); await anotar(tx, actorId, "update", tipo, [id]); }); }
  catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") existe = false; else throw error; }
  redirect(existe ? con(regreso(f), "ok", "Cambios guardados") : con(regreso(f), "error", "falta"));
}

// Devuelve cuántos se eliminaron de verdad.
async function quitar(tipo: string, ids: string[], actorId: string) {
  const where = { id: { in: ids } }, select = { id: true };
  const { filas, archivos } = await db.$transaction(async (tx) => {
    const materiales = tipo === "material" ? await tx.material.findMany({ where, select: { id: true, url: true } }) : [];
    const filas = tipo === "material" ? materiales : tipo === "anuncio" ? await tx.post.findMany({ where, select }) : await tx.event.findMany({ where, select });
    if (filas.length) await anotar(tx, actorId, "delete", tipo, filas.map(x => x.id));
    if (tipo === "material") await tx.material.deleteMany({ where });
    else if (tipo === "anuncio") await tx.post.deleteMany({ where });
    else await tx.event.deleteMany({ where });
    return { filas, archivos: materiales.map(m => m.url) };
  });
  // Los archivos van después: si algo falla, queda un archivo de más y no un material publicado sin su PDF.
  for (const url of archivos) await descartar(url);
  return filas.length;
}
export async function borrarUno(itemId: string, f: FormData) {
  const actorId = await requireAdmin(), tipo = txt(f, "tipo");
  if (!ID.test(itemId) || !TIPOS.includes(tipo)) redirect(con("/admin", "error", "falta"));
  redirect(await quitar(tipo, [itemId], actorId) ? con(regreso(f), "ok", "Eliminado") : con(regreso(f), "error", "falta"));
}
export async function borrarVarios(f: FormData) {
  const actorId = await requireAdmin(), tipo = txt(f, "tipo");
  const ids = [...new Set(f.getAll("ids").filter((v): v is string => typeof v === "string" && ID.test(v)))].slice(0, 100);
  if (!TIPOS.includes(tipo)) redirect(con("/admin", "error", "falta"));
  redirect(con(regreso(f), "ok", `Eliminados: ${await quitar(tipo, ids, actorId)}`));
}
export async function revocarSesion(f: FormData) {
  const actorId = await requireAdmin(), sessionId = txt(f, "sessionId");
  if (!/^[\da-f-]{36}$/i.test(sessionId)) throw new Error("Sesión no válida.");
  await db.$transaction(async (tx) => {
    const { count } = await tx.authSession.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt: new Date() } });
    if (count) await anotar(tx, actorId, "revoke", "session", [sessionId]);
  });
  revalidatePath("/admin");
}
export async function salir() { await revokeCurrentSession("admin"); redirect("/admin/login"); }
