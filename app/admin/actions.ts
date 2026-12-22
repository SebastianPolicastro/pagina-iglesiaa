"use server";
import { del, get } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin, revokeCurrentSession } from "@/lib/auth";
import { Area as AreaEnum } from "@prisma/client";
import { guardarExamenes } from "@/lib/examenes";
import { announcementSchema, areaSchema, eventSchema, hasPdfSignature, materialEditSchema, materialSchema } from "@/lib/schemas.mjs";
const area = (v: string): AreaEnum | undefined => areaSchema.safeParse(v).success ? v as AreaEnum : undefined;
const txt = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" ? v.trim() : ""; };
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
const volver = (f: FormData, msg: string) => {
  const v = txt(f, "volver");
  redirect(`${v.startsWith("/admin") ? v : "/admin"}${v.includes("?") ? "&" : "?"}ok=${encodeURIComponent(msg)}`);
};

export async function guardarPdf(title: string, a: string, pathname: string, exams: string[], description: string) {
  await requireAdmin();
  const parsed = materialSchema.safeParse({ title, area: a, pathname, exams, description });
  if (!parsed.success) throw new Error("Datos del material no validos.");
  const { title: normalizedTitle, pathname: validPath } = parsed.data;
  const validArea = area(parsed.data.area);
  if (!validArea) throw new Error("Area de material no valida.");
  let pdfValid = false;
  try { pdfValid = await esPdf(validPath); } catch { await del(validPath).catch(() => undefined); throw new Error("No se pudo verificar el archivo."); }
  if (!pdfValid) { await del(validPath).catch(() => undefined); throw new Error("El archivo no es un PDF valido."); }
  const actorId = await adminId();
  try {
    await db.$transaction(async (tx) => {
      const material = await tx.material.create({ data: { title: normalizedTitle, area: validArea, url: validPath, ...guardarExamenes(parsed.data.exams), description: parsed.data.description || null } });
      await tx.auditLog.create({ data: { actorId, action: "create", entity: "material", entityId: material.id } });
    });
  } catch { await del(validPath).catch(() => undefined); throw new Error("No se pudo guardar el material."); }
  revalidatePath("/admin");
}
export async function guardar(f: FormData) {
  await requireAdmin();
  const tipo = txt(f, "tipo"), title = txt(f, "title"), body = txt(f, "body");
  const actorId = await adminId();
  if (tipo === "anuncio") {
    const parsed = announcementSchema.safeParse({ title, body });
    if (!parsed.success) throw new Error("Datos de anuncio no validos.");
    await db.$transaction(async (tx) => {
      const post = await tx.post.create({ data: parsed.data });
      await tx.auditLog.create({ data: { actorId, action: "create", entity: "anuncio", entityId: post.id } });
    });
  } else if (tipo === "evento") {
    const parsed = eventSchema.safeParse({ title, body, start: txt(f, "start") });
    if (!parsed.success) throw new Error("Datos de evento no validos.");
    await db.$transaction(async (tx) => {
      const event = await tx.event.create({ data: { title: parsed.data.title, note: parsed.data.body, start: parsed.data.start } });
      await tx.auditLog.create({ data: { actorId, action: "create", entity: "evento", entityId: event.id } });
    });
  } else throw new Error("Tipo de publicacion no valido.");
  volver(f, "Guardado");
}
export async function actualizar(f: FormData) {
  await requireAdmin();
  const tipo = txt(f, "tipo"), id = txt(f, "id"), title = txt(f, "title"), body = txt(f, "body");
  if (!/^[\w-]{1,64}$/.test(id)) throw new Error("Identificador de registro no valido.");
  const actorId = await adminId();
  if (tipo === "material") {
    const parsed = materialEditSchema.safeParse({ title, area: txt(f, "area"), exams: f.getAll("formUrl"), description: txt(f, "description") });
    if (!parsed.success) redirect(`/admin/editar/material/${encodeURIComponent(id)}?error=1`);
    const validArea = area(parsed.data.area);
    if (!validArea) redirect(`/admin/editar/material/${encodeURIComponent(id)}?error=1`);
    await db.$transaction(async (tx) => {
      await tx.material.update({ where: { id }, data: { title: parsed.data.title, area: validArea, ...guardarExamenes(parsed.data.exams), description: parsed.data.description || null } });
      await tx.auditLog.create({ data: { actorId, action: "update", entity: tipo, entityId: id } });
    });
  } else if (tipo === "anuncio") {
    const parsed = announcementSchema.safeParse({ title, body });
    if (!parsed.success) throw new Error("Datos de anuncio no validos.");
    await db.$transaction(async (tx) => {
      await tx.post.update({ where: { id }, data: parsed.data });
      await tx.auditLog.create({ data: { actorId, action: "update", entity: tipo, entityId: id } });
    });
  } else if (tipo === "evento") {
    const parsed = eventSchema.safeParse({ title, body, start: txt(f, "start") });
    if (!parsed.success) throw new Error("Datos de evento no validos.");
    await db.$transaction(async (tx) => {
      await tx.event.update({ where: { id }, data: { title: parsed.data.title, note: parsed.data.body, start: parsed.data.start } });
      await tx.auditLog.create({ data: { actorId, action: "update", entity: tipo, entityId: id } });
    });
  } else throw new Error("Tipo de publicacion no valido.");
  volver(f, "Cambios guardados");
}
async function quitar(tipo: string, ids: string[], actorId: string) {
  if (!ids.length) return;
  if (tipo === "material") {
    const ms = await db.material.findMany({ where: { id: { in: ids } } });
    await del(ms.map(m => m.url));
    await db.$transaction(async (tx) => {
      await tx.auditLog.createMany({ data: ms.map((m) => ({ actorId, action: "delete", entity: "material", entityId: m.id })) });
      await tx.material.deleteMany({ where: { id: { in: ms.map(m => m.id) } } });
    });
  }
  if (tipo === "anuncio") await db.$transaction(async (tx) => {
    const rows = await tx.post.findMany({ where: { id: { in: ids } }, select: { id: true } });
    await tx.auditLog.createMany({ data: rows.map(({ id }) => ({ actorId, action: "delete", entity: tipo, entityId: id })) });
    await tx.post.deleteMany({ where: { id: { in: rows.map(({ id }) => id) } } });
  });
  if (tipo === "evento") await db.$transaction(async (tx) => {
    const rows = await tx.event.findMany({ where: { id: { in: ids } }, select: { id: true } });
    await tx.auditLog.createMany({ data: rows.map(({ id }) => ({ actorId, action: "delete", entity: tipo, entityId: id })) });
    await tx.event.deleteMany({ where: { id: { in: rows.map(({ id }) => id) } } });
  });
}
export async function borrarUno(itemId: string, f: FormData) {
  await requireAdmin();
  if (!/^[\w-]{1,64}$/.test(itemId)) throw new Error("Identificador de registro no valido.");
  const actorId = await adminId();
  await quitar(txt(f, "tipo"), [itemId], actorId);
  volver(f, "Eliminado");
}
export async function borrarVarios(f: FormData) {
  await requireAdmin();
  const ids = [...new Set(f.getAll("ids").filter((v): v is string => typeof v === "string" && v.length <= 64))].slice(0, 100);
  const tipo = txt(f, "tipo");
  if (!["material", "anuncio", "evento"].includes(tipo)) throw new Error("Tipo de publicación no válido.");
  const id = await adminId();
  await quitar(tipo, ids, id); volver(f, `Eliminados: ${ids.length}`);
}
async function adminId() {
  const { cookies: getCookies } = await import("next/headers");
  const { jwtVerify } = await import("jose");
  const token = (await getCookies()).get("admin")?.value;
  if (!token) throw new Error("No autorizado.");
  const secret = process.env.AUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET no está configurado.");
  const { payload } = await jwtVerify(token, new TextEncoder().encode(secret));
  if (typeof payload.sub !== "string") throw new Error("No autorizado.");
  return payload.sub;
}
export async function revocarSesion(f: FormData) {
  await requireAdmin();
  const sessionId = txt(f, "sessionId");
  if (!/^[\da-f-]{36}$/i.test(sessionId)) throw new Error("Sesión no válida.");
  const actorId = await adminId();
  await db.$transaction(async (tx) => {
    const result = await tx.authSession.updateMany({ where: { id: sessionId, revokedAt: null }, data: { revokedAt: new Date() } });
    if (result.count) await tx.auditLog.create({ data: { actorId, action: "revoke", entity: "session", entityId: sessionId } });
  });
  revalidatePath("/admin");
}
export async function salir() { await revokeCurrentSession("admin"); redirect("/admin/login"); }
