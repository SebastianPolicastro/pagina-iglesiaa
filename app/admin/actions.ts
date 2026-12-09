"use server";
import { del } from "@vercel/blob";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
const esForm = (u: string) => /^https:\/\/(forms\.gle\/|docs\.google\.com\/forms\/)/.test(u);

export async function guardarPdf(title: string, area: string, pathname: string) {
  await requireAdmin();
  await db.material.create({ data: { title, area: area === "LIDERES" ? "LIDERES" : "MIEMBROS", url: pathname } });
  revalidatePath("/admin");
}
export async function guardar(f: FormData) {
  await requireAdmin();
  const t = (k: string) => String(f.get(k) ?? "").trim();
  const tipo = t("tipo"), title = t("title");
  if (tipo === "examen") {
    const url = t("url");
    if (url && !esForm(url)) redirect("/admin?error=link");
    await db.material.update({ where: { id: t("id") }, data: { formUrl: url || null } });
  }
  if (tipo === "anuncio") await db.post.create({ data: { title, body: t("body") } });
  if (tipo === "evento") await db.event.create({ data: { title, note: t("body"), start: new Date(t("start") + "-03:00") } });
  redirect("/admin?ok=1");
}
export async function borrar(f: FormData) {
  await requireAdmin();
  const id = String(f.get("id")), tipo = f.get("tipo");
  if (tipo === "material") { const m = await db.material.delete({ where: { id } }); await del(m.url); }
  if (tipo === "anuncio") await db.post.delete({ where: { id } });
  if (tipo === "evento") await db.event.delete({ where: { id } });
  revalidatePath("/admin");
}
