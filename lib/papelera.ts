import { randomUUID } from "node:crypto";
import { del } from "@vercel/blob";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

export const DIAS_EN_PAPELERA = 30;
type Tx = Prisma.TransactionClient;

// Borra un archivo que ya nadie usa. Nunca uno de un material publicado o que todavía se puede recuperar.
export async function descartar(pathname: string) {
  try {
    const [publicados, guardados] = await Promise.all([
      db.material.count({ where: { url: pathname } }),
      db.papelera.count({ where: { datos: { path: ["url"], equals: pathname } } }),
    ]);
    if (!publicados && !guardados) await del(pathname);
  } catch (error) { console.error("Quedó un PDF sin usar en el almacenamiento", pathname, error); }
}

// Pasa los elementos a la papelera. Devuelve sus códigos.
export async function aPapelera(tx: Tx, tipo: string, ids: string[], actorId: string) {
  const where = { id: { in: ids } };
  const filas = tipo === "material" ? await tx.material.findMany({ where }) : tipo === "anuncio" ? await tx.post.findMany({ where }) : tipo === "examen" ? await tx.exam.findMany({ where, include: { turns: true } }) : await tx.event.findMany({ where });
  if (!filas.length) return [];
  await tx.papelera.createMany({ data: filas.map(f => ({ id: f.id, tipo, titulo: f.title, datos: JSON.parse(JSON.stringify(f)), actorId })) });
  const hallados = { id: { in: filas.map(f => f.id) } };
  if (tipo === "material") await tx.material.deleteMany({ where: hallados });
  else if (tipo === "anuncio") await tx.post.deleteMany({ where: hallados });
  else if (tipo === "examen") await tx.exam.deleteMany({ where: hallados });   // sus códigos y notas se van con él, y vuelven con él
  else await tx.event.deleteMany({ where: hallados });
  return filas.map(f => f.id);
}

// Todas las fechas de un evento que se repite pasan juntas, como un solo elemento. Devuelve cuántas eran.
export async function serieAPapelera(tx: Tx, serie: string, actorId: string) {
  const eventos = await tx.event.findMany({ where: { serie }, orderBy: { start: "asc" } });
  if (!eventos.length) return 0;
  await tx.papelera.create({ data: { id: randomUUID(), tipo: "serie", titulo: eventos[0].title, datos: JSON.parse(JSON.stringify(eventos)), actorId } });
  return (await tx.event.deleteMany({ where: { id: { in: eventos.map(e => e.id) } } })).count;
}

// Vuelve a publicar un elemento tal como estaba. Devuelve qué era y su código, o null si ya no está.
export async function recuperar(tx: Tx, id: string) {
  const x = await tx.papelera.findUnique({ where: { id } });
  if (!x || !(await tx.papelera.deleteMany({ where: { id } })).count) return null;
  // Las fechas guardadas son texto en formato ISO: Prisma las acepta así.
  if (x.tipo === "material") await tx.material.create({ data: x.datos as Prisma.MaterialCreateInput });
  else if (x.tipo === "anuncio") await tx.post.create({ data: x.datos as Prisma.PostCreateInput });
  else if (x.tipo === "examen") {
    const { turns, ...examen } = x.datos as unknown as Prisma.ExamCreateInput & { turns: Prisma.ExamTurnCreateManyInput[] };
    await tx.exam.create({ data: examen });
    await tx.examTurn.createMany({ data: turns.map(t => ({ ...t, questions: t.questions ?? undefined })) });
  }
  else if (x.tipo === "serie") {
    const eventos = x.datos as unknown as (Prisma.EventCreateManyInput & { serie: string })[];
    await tx.event.createMany({ data: eventos });
    return { tipo: x.tipo, id: eventos[0].serie };
  }
  else await tx.event.create({ data: x.datos as Prisma.EventCreateInput });
  return { tipo: x.tipo, id };
}

// Lo que pasó los 30 días se borra del todo, con su PDF.
export async function vaciarVencidos() {
  const vencidos = await db.papelera.findMany({ where: { borrado: { lt: new Date(Date.now() - DIAS_EN_PAPELERA * 864e5) } }, take: 100 });
  if (!vencidos.length) return;
  await db.papelera.deleteMany({ where: { id: { in: vencidos.map(x => x.id) } } });
  for (const { datos } of vencidos) { const url = (datos as { url?: string }).url; if (url) await descartar(url); }
}
