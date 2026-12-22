// TEMPORAL: ordena los PDF subidos antes del visor nuevo. Se elimina en cuanto termina. No borra los archivos originales.
import { createHash, timingSafeEqual } from "node:crypto";
import { get, put } from "@vercel/blob";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db";
export const maxDuration = 60;
const HUELLA = Buffer.from("d7d345f8ce524ec2d1174af1dcb8968150d34ed02d00ded0f9d67470b60cd351", "hex");
const bajar = async (url: string) => { const f = await get(url, { access: "private", useCache: false }); if (!f?.stream) throw new Error("sin archivo"); return new Uint8Array(await new Response(f.stream).arrayBuffer()); };
export async function POST(request: Request) {
  if (!timingSafeEqual(createHash("sha256").update(request.headers.get("x-llave") ?? "").digest(), HUELLA)) return new Response("No encontrado", { status: 404 });
  const m = await db.material.findUnique({ where: { id: new URL(request.url).searchParams.get("id") ?? "" } });
  if (!m) return new Response("No encontrado", { status: 404 });
  if (m.url.startsWith("pdfs/ordenado-")) return Response.json({ id: m.id, ya: true });
  const antes = await bajar(m.url), pdf = await PDFDocument.load(antes, { updateMetadata: false }), paginas = pdf.getPageCount();
  const bytes = await pdf.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false });
  const nuevo = await put(`pdfs/ordenado-${crypto.randomUUID()}.pdf`, Buffer.from(bytes), { access: "private", contentType: "application/pdf" });
  // Se relee lo guardado antes de usarlo
  const guardado = await bajar(nuevo.pathname), igual = Buffer.compare(guardado, bytes) === 0, despues = (await PDFDocument.load(guardado, { updateMetadata: false })).getPageCount();
  if (!igual || despues !== paginas) return Response.json({ id: m.id, error: "no coincide", nuevo: nuevo.pathname }, { status: 500 });
  const { count } = await db.material.updateMany({ where: { id: m.id, url: m.url }, data: { url: nuevo.pathname } });
  return Response.json({ id: m.id, paginas, antes: antes.length, despues: bytes.length, viejo: m.url, nuevo: nuevo.pathname, cambiado: count });
}
