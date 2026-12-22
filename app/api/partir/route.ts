// TEMPORAL: deja el Módulo 1 de a una página por hoja. Se elimina en cuanto termina. No borra los archivos anteriores.
import { createHash, timingSafeEqual } from "node:crypto";
import { get, put } from "@vercel/blob";
import { PDFDocument, PDFPage } from "pdf-lib";
import { db } from "@/lib/db";
export const maxDuration = 60;
const LLAVE = Buffer.from("fb92d2d7dd00a0a51fd0a8aa9dbb27642a643d6190b016a4f0489f771c48a456", "hex"), ORIGEN = "b7fd9cb94aeb5018ddb262b1d254b2f9d8ff170c176341a7009be96c10d6e0f3", RESULTADO = "bc8820148565197a94eeec1d30f349b2ea892390dfbf4d6757684465f1435287";
// Por hoja: dónde termina la página izquierda y dónde empieza la derecha (0 = está en blanco)
const CORTES = [[0,400.4],[396.9,403.9],[397.8,405.7],[388.1,396.9],[0,399.5],[395.1,403],[389.8,400.4],[381.9,395.1],[390.7,397.8],[389.8,397.8],[389,396.9],[395.1,402.2],[392.5,400.4],[391.6,403],[389,396],[383.7,393.4],[391.6,399.5],[0,405.7],[389.8,399.5],[389,394.2],[390.7,401.3],[390.7,396],[392.5,399.5],[387.2,392.5],[391.6,396],[385.4,393.4],[0,397.8],[393.4,398.6],[390.7,397.8],[386.3,394.2],[387.2,392.5],[386.3,394.2],[383.7,393.4],[0,398.6],[386.3,396],[390.7,396],[384.6,398.6],[383.7,393.4],[381,391.6],[389,393.4],[387.2,398.6],[377.5,393.4],[381,392.5],[377.5,390.7],[380.2,393.4],[382.8,392.5],[391.6,401.3],[389,400.4],[385.4,395.1],[383.7,394.2],[382.8,396.9],[385.4,397.8],[385.4,400.4],[385.4,401.3],[381,390.7],[388.1,402.2],[392.5,401.3],[389,397.8],[395.1,403],[387.2,397.8],[388.1,400.4],[389.8,400.4],[391.6,400.4],[392.5,400.4],[392.5,402.2],[396,401.3],[392.5,403],[395.1,403],[392.5,401.3],[396.9,402.2],[394.2,403],[392.5,403],[395.1,403.9],[399.5,0]];
const huella = (b: Uint8Array) => createHash("sha256").update(b).digest("hex");
const bajar = async (url: string) => { const f = await get(url, { access: "private", useCache: false }); if (!f?.stream) throw new Error("sin archivo"); return new Uint8Array(await new Response(f.stream).arrayBuffer()); };
export async function POST(request: Request) {
  if (!timingSafeEqual(createHash("sha256").update(request.headers.get("x-llave") ?? "").digest(), LLAVE)) return new Response("No encontrado", { status: 404 });
  const m = await db.material.findUnique({ where: { id: new URL(request.url).searchParams.get("id") ?? "" } });
  if (!m) return new Response("No encontrado", { status: 404 });
  const antes = await bajar(m.url);
  if (huella(antes) !== ORIGEN) return Response.json({ id: m.id, error: "no es el Módulo 1 esperado" }, { status: 409 });
  const pdf = await PDFDocument.load(antes, { updateMetadata: false }), hojas = pdf.getPages();
  for (let i = hojas.length - 1; i >= 0; i--) {
    const [izq, der] = CORTES[i], hoja = hojas[i], cajas: number[][] = [];
    hoja.node.normalize();
    if (izq) cajas.push([19, izq]);
    if (der) cajas.push([der, 775]);
    cajas.forEach(([a, b], k) => {
      let p = hoja;
      if (k < cajas.length - 1) { const n = hoja.node.clone(pdf.context); p = PDFPage.of(n, pdf.context.register(n), pdf); pdf.insertPage(i + k, p); }
      p.setMediaBox(a, 14, b - a, 586); p.setCropBox(a, 14, b - a, 586);
    });
  }
  const bytes = await pdf.save({ useObjectStreams: true, addDefaultPage: false, updateFieldAppearances: false });
  // Solo se usa si es idéntico al que se revisó página por página
  if (huella(bytes) !== RESULTADO) return Response.json({ id: m.id, error: "resultado distinto al revisado" }, { status: 500 });
  const nuevo = await put(`pdfs/ordenado-${crypto.randomUUID()}.pdf`, Buffer.from(bytes), { access: "private", contentType: "application/pdf" });
  if (huella(await bajar(nuevo.pathname)) !== RESULTADO) return Response.json({ id: m.id, error: "no se guardó bien", nuevo: nuevo.pathname }, { status: 500 });
  const { count } = await db.material.updateMany({ where: { id: m.id, url: m.url }, data: { url: nuevo.pathname } });
  return Response.json({ id: m.id, paginas: pdf.getPageCount(), viejo: m.url, nuevo: nuevo.pathname, cambiado: count });
}
