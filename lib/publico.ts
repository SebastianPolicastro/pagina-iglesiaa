import type { Area, Event, Post } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db";

// Lo que ve cualquier visita (encuentros, anuncios y materiales) se guarda en una copia: abre al instante aunque la base esté dormida, y si la base falla se sigue viendo lo último.
// Al publicar, cambiar o eliminar desde Gestión, la copia se descarta en el momento. Un cambio hecho a mano en la base tarda hasta 5 minutos.
export const CONTENIDO = "contenido";
const opciones = { tags: [CONTENIDO], revalidate: 300 };

// La copia guarda las fechas como texto: acá vuelven a ser fechas.
const conFechas = (es: Event[]) => es.map(e => ({ ...e, start: new Date(e.start), end: e.end && new Date(e.end) }));

const leerEncuentros = unstable_cache((desde: string, hasta: string) => db.event.findMany({ where: { start: { lt: new Date(hasta) }, OR: [{ start: { gte: new Date(desde) } }, { end: { gt: new Date(desde) } }] }, orderBy: { start: "asc" } }), ["encuentros"], opciones);
export const encuentrosEntre = async (desde: Date, hasta: Date) => conFechas(await leerEncuentros(desde.toISOString(), hasta.toISOString()));

// Se guardan varios: si la copia es de ayer, los que ya empezaron se saltean y queda el que sigue.
const leerProximos = unstable_cache(() => db.event.findMany({ where: { start: { gte: new Date() } }, orderBy: { start: "asc" }, take: 12 }), ["proximos"], opciones);
export const proximos = async (desde: Date) => conFechas(await leerProximos()).filter(e => e.start >= desde);

// El material de Líderes pide clave: no se guarda en la copia, se lee siempre de la base.
const campos = { id: true, title: true, description: true, formUrl: true, moreForms: true };
// A cada material se le suman los códigos de sus exámenes propios, los que se rinden en el sitio.
async function conPropios<M extends { id: string }>(ms: M[]) {
  const es = ms.length ? await db.exam.findMany({ where: { materialId: { in: ms.map(m => m.id) } }, orderBy: { createdAt: "asc" }, select: { id: true, materialId: true } }) : [];
  return ms.map(m => ({ ...m, propios: es.filter(e => e.materialId === m.id).map(e => e.id) }));
}
const delArea = async (area: Area) => conPropios(await db.material.findMany({ where: { area }, orderBy: { date: "asc" }, select: campos }));
const delAreaEnCopia = unstable_cache(delArea, ["materiales"], opciones);
export const materiales = (area: Area) => area === "LIDERES" ? delArea(area) : delAreaEnCopia(area);
// Si no está en la copia, se busca en la base antes de decir que no existe.
export const material = async (id: string, area: Area) => (await materiales(area)).find(m => m.id === id) ?? (await conPropios(await db.material.findMany({ where: { id, area }, select: campos })))[0];

const leerAnuncios = unstable_cache((saltear: number, cuantos: number) => db.post.findMany({ orderBy: [{ date: "desc" }, { id: "desc" }], skip: saltear, take: cuantos }), ["anuncios"], opciones);
export const anuncios = async (saltear: number, cuantos: number): Promise<Post[]> => (await leerAnuncios(saltear, cuantos)).map(p => ({ ...p, date: new Date(p.date) }));

// Uno solo, para la página que se abre desde un link compartido.
const CODIGO = /^[\w-]{1,64}$/;
const leerEncuentro = unstable_cache((id: string) => db.event.findUnique({ where: { id } }), ["encuentro"], opciones);
export const encuentro = async (id: string) => { const e = CODIGO.test(id) ? await leerEncuentro(id) : null; return e && conFechas([e])[0]; };
const leerAnuncio = unstable_cache((id: string) => db.post.findUnique({ where: { id } }), ["anuncio"], opciones);
export const anuncio = async (id: string) => { const p = CODIGO.test(id) ? await leerAnuncio(id) : null; return p && { ...p, date: new Date(p.date) }; };
