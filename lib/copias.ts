import { gunzipSync, gzipSync } from "node:zlib";
import { del, get, list, put } from "@vercel/blob";
import { sacarCopia, sobran, zip, type Copia } from "@/lib/copia.mjs";
import { db } from "@/lib/db";
import { dia, fecha } from "@/lib/fechas";

// Las copias van al mismo almacenamiento privado que los PDF, aparte de la base: si se pierde la base, siguen estando. Hay una por día y quedan las últimas 30.
const CARPETA = "copias/";
// Si el almacenamiento no responde, se deja de insistir.
const hasta = (segundos: number) => ({ abortSignal: AbortSignal.timeout(segundos * 1000) });
const guardadas = async (espera = 60) => (await list({ prefix: CARPETA, ...hasta(espera) })).blobs.sort((a, b) => b.pathname.localeCompare(a.pathname));
async function bajar(ruta: string) {
  const archivo = await get(ruta, { access: "private", useCache: false, ...hasta(60) });
  return archivo?.stream ? Buffer.from(await new Response(archivo.stream).arrayBuffer()) : null;
}

export async function hacerCopia() {
  const copia = gzipSync(JSON.stringify(await sacarCopia(db)));
  await put(`${CARPETA}${dia(new Date())}.json.gz`, copia, { access: "private", contentType: "application/gzip", allowOverwrite: true, ...hasta(60) });
  // Las más viejas se borran recién ahora, con la nueva ya guardada: si un día deja de andar, las anteriores no se pierden.
  const viejas = sobran((await guardadas()).map(c => c.pathname));
  if (viejas.length) await del(viejas, hasta(60));
}
// Se llama al ingresar a Gestión. Si la última tiene más de un día, anoche no se pudo: se hace ahora.
export async function copiaSiFalta() {
  try {
    const [ultima] = await guardadas();
    if (!ultima || Date.now() - ultima.uploadedAt.getTime() > 26 * 36e5) await hacerCopia();
  } catch (error) { console.error("No se pudo guardar la copia de seguridad", error); }
}
// Cuándo se guardó la última y cuántos días pasaron. Null si todavía no hay ninguna.
export async function ultimaCopia() {
  const [ultima] = await guardadas(5);
  return ultima ? { cuando: ultima.uploadedAt, dias: Math.floor((Date.now() - ultima.uploadedAt.getTime()) / 864e5) } : null;
}

const leeme = (hecha: Date, van: string[], faltan: string[]) => `Copia de seguridad del sitio de Una Puerta a la Esperanza
Es del ${fecha(hecha)}.

datos.json tiene todo lo cargado en Gestión. En la carpeta pdfs están los archivos de los materiales:
${van.join("\n") || "  (ninguno)"}
${faltan.length ? `\nNo estaban en el almacenamiento cuando se bajó esta copia:\n${faltan.join("\n")}\n` : ""}
Tiene nombres de personas y notas de exámenes: guardala en un lugar privado. No tiene contraseñas.
Para volver a cargarla, quien mantiene el sitio tiene los pasos en README.md, en "Copias de seguridad".
`;
// Todo en un solo .zip: los datos de la última copia, los PDF y una hoja que dice qué es cada cosa. Los PDF se traen de a uno, mientras se baja.
export async function copiaParaBajar() {
  const [ultima] = await guardadas(), guardada = ultima && await bajar(ultima.pathname);
  if (!guardada) return null;
  const datos = gunzipSync(guardada), { hecha, tablas } = JSON.parse(datos.toString()) as Copia, cuando = new Date(hecha);
  const pdfs = [...tablas.Material.map(m => [m.url, m.title]), ...tablas.Papelera.filter(x => x.tipo === "material").map(x => [(x.datos as { url: string }).url, `${x.titulo} (en la papelera)`])] as [string, string][];
  async function* archivos() {
    yield { nombre: "datos.json", datos };
    const van: string[] = [], faltan: string[] = [];
    for (const [ruta, titulo] of pdfs) {
      const pdf = await bajar(ruta);
      (pdf ? van : faltan).push(`  ${ruta}: ${titulo}`);
      if (pdf) yield { nombre: ruta, datos: pdf };
    }
    yield { nombre: "LEEME.txt", datos: Buffer.from(leeme(cuando, van, faltan)) };
  }
  return { nombre: `copia-del-sitio-${dia(cuando)}.zip`, archivo: zip(archivos(), cuando) };
}
