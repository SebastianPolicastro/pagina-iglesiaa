import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { NextApiRequest, NextApiResponse } from "next";
import { get } from "@vercel/blob";
import { db } from "@/lib/db";
import { sesionActiva } from "@/lib/sesion";

// Se publica como /pdf/:id (ver next.config.ts). Está en pages/ porque las rutas de app/ quitan Content-Length,
// y sin ese dato el visor no puede pedir el PDF por partes: espera el archivo entero para mostrar la primera página.
export const config = { api: { responseLimit: false }, supportsResponseStreaming: true };
// Con ?descargar el archivo se guarda con el título del material. El celular suele ignorar el atributo `download` del enlace y abre el PDF encima del sitio.
const adjunto = (titulo: string) => `attachment; filename*=UTF-8''${encodeURIComponent(`${titulo}.pdf`).replace(/['()*]/g, c => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)}`;
const uno = (v: string | string[] | undefined) => Array.isArray(v) ? v[0] : v;

export default async function pdf(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "GET" && req.method !== "HEAD") return res.setHeader("Allow", "GET, HEAD").status(405).end();
  const id = uno(req.query.id) ?? "";
  const material = /^[\w-]{1,64}$/.test(id) ? await db.material.findUnique({ where: { id } }) : null;
  if (!material) return res.status(404).send("No encontrado");
  const reservado = material.area === "LIDERES";
  if (reservado && !(await sesionActiva(req.cookies.lider, "lider")) && !(await sesionActiva(req.cookies.admin, "admin"))) return res.setHeader("Cache-Control", "no-store").redirect(307, "/lideres");

  const pedido: Record<string, string> = {};
  for (const k of ["range", "if-range"]) { const v = uno(req.headers[k]); if (v) pedido[k] = v; }
  // Con una señal de corte, Next entrega la respuesta sin guardar otra copia entera en memoria.
  const corte = new AbortController();
  const file = await get(material.url, { access: "private", abortSignal: corte.signal, headers: pedido, ifNoneMatch: (!reservado && req.headers["if-none-match"]) || undefined });
  if (!file) return res.status(404).send("No encontrado");
  // El navegador puede guardar una copia, pero siempre vuelve a preguntar antes de usarla. La de líderes no se guarda.
  res.setHeader("Cache-Control", reservado ? "private, no-store" : "private, no-cache");
  const etag = file.headers.get("etag");
  if (etag) res.setHeader("ETag", etag);
  if (file.statusCode === 304) return res.status(304).end();
  const parte = file.headers.get("content-range"), largo = file.headers.get("content-length");
  res.status(parte ? 206 : 200).setHeader("Content-Type", "application/pdf").setHeader("Content-Disposition", req.query.descargar === undefined ? "inline" : adjunto(material.title)).setHeader("Accept-Ranges", "bytes");
  if (parte) res.setHeader("Content-Range", parte);
  if (largo && !file.headers.get("content-encoding")) res.setHeader("Content-Length", largo);
  if (req.method === "HEAD") { corte.abort(); return res.end(); }
  // Si la persona cierra el visor o este pasa a pedir por partes, se corta la descarga.
  try { await pipeline(Readable.fromWeb(file.stream as import("node:stream/web").ReadableStream), res); } catch { res.destroy(); }
}
