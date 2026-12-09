"use server";
import { del } from "@vercel/blob";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AREAS } from "@/lib/areas";
const esForm = (u: string) => /^https:\/\/(forms\.gle\/|docs\.google\.com\/forms\/)/.test(u);
const area = (v: string) => AREAS.find(a => a.id === v)?.id ?? "MIEMBROS";
const txt = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const volver = (f: FormData, msg: string) => {
  const v = txt(f, "volver");
  redirect(`${v.startsWith("/admin") ? v : "/admin"}${v.includes("?") ? "&" : "?"}ok=${encodeURIComponent(msg)}`);
};

export async function guardarPdf(title: string, a: string, pathname: string, formUrl: string) {
  await requireAdmin();
  await db.material.create({ data: { title: title.trim(), area: area(a), url: pathname, formUrl: esForm(formUrl.trim()) ? formUrl.trim() : null } });
  revalidatePath("/admin");
}
export async function guardar(f: FormData) {
  await requireAdmin();
  const tipo = txt(f, "tipo");
  if (tipo === "anuncio") await db.post.create({ data: { title: txt(f, "title"), body: txt(f, "body") } });
  if (tipo === "evento") await db.event.create({ data: { title: txt(f, "title"), note: txt(f, "body"), start: new Date(txt(f, "start") + "-03:00") } });
  volver(f, "Guardado");
}
export async function actualizar(f: FormData) {
  await requireAdmin();
  const tipo = txt(f, "tipo"), id = txt(f, "id");
  if (tipo === "material") {
    const u = txt(f, "formUrl");
    if (u && !esForm(u)) redirect(`/admin/editar/material/${id}?error=1`);
    await db.material.update({ where: { id }, data: { title: txt(f, "title"), area: area(txt(f, "area")), formUrl: u || null } });
  }
  if (tipo === "anuncio") await db.post.update({ where: { id }, data: { title: txt(f, "title"), body: txt(f, "body") } });
  if (tipo === "evento") await db.event.update({ where: { id }, data: { title: txt(f, "title"), note: txt(f, "body"), start: new Date(txt(f, "start") + "-03:00") } });
  volver(f, "Cambios guardados");
}
async function quitar(tipo: string, ids: string[]) {
  if (!ids.length) return;
  if (tipo === "material") {
    const ms = await db.material.findMany({ where: { id: { in: ids } } });
    await db.material.deleteMany({ where: { id: { in: ids } } });
    try { await del(ms.map(m => m.url)); } catch {}
  }
  if (tipo === "anuncio") await db.post.deleteMany({ where: { id: { in: ids } } });
  if (tipo === "evento") await db.event.deleteMany({ where: { id: { in: ids } } });
}
export async function borrarUno(f: FormData) { await requireAdmin(); await quitar(txt(f, "tipo"), [txt(f, "id")]); volver(f, "Eliminado"); }
export async function borrarVarios(f: FormData) {
  await requireAdmin();
  const ids = f.getAll("ids").map(String);
  await quitar(txt(f, "tipo"), ids); volver(f, `Eliminados: ${ids.length}`);
}
export async function salir() { (await cookies()).delete("admin"); redirect("/admin/login"); }
