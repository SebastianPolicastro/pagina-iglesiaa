"use client";
import { useEffect, useRef, useState } from "react";
import Icono from "@/app/ui/Icono";
import { Aviso } from "@/app/ui/Mensajes";

const archivo = (partes: BlobPart[], titulo: string) => new File(partes, `${titulo.replace(/[\\/:]/g, "-")}.pdf`, { type: "application/pdf" });
// El iPad se presenta como una Mac, pero con pantalla táctil.
const esIphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

// En el iPhone muchos navegadores abren el PDF aunque el sitio lo mande como descarga. Ahí se baja sin salir de la página
// y se abre el menú del teléfono, que tiene "Guardar en Archivos". En los demás es un enlace común.
export default function Descargar({ src, titulo }: { src: string; titulo: string }) {
  const [avance, setAvance] = useState<number | null>(null), [pdf, setPdf] = useState<File | null>(null), [error, setError] = useState(false);
  const corte = useRef<AbortController | null>(null), enlace = `${src}?descargar`;
  useEffect(() => () => corte.current?.abort(), []);

  async function guardar(file: File) {
    // Si la persona cierra el menú, o el iPhone pide otro toque porque la descarga tardó, el botón queda listo para abrirlo.
    try { await navigator.share({ files: [file] }); } catch (e) { if (!["AbortError", "NotAllowedError", "InvalidStateError"].includes((e as Error).name)) setError(true); }
  }
  async function bajar() {
    const { signal } = corte.current = new AbortController();
    setError(false); setAvance(0);
    try {
      const r = await fetch(src, { signal });
      if (!r.ok || !r.body) throw new Error(`El PDF respondió ${r.status}`);
      // Se venció el ingreso de líderes: el enlace lleva a ingresar de nuevo.
      if (!r.headers.get("content-type")?.startsWith("application/pdf")) return location.assign(enlace);
      const total = Number(r.headers.get("content-length")), partes: BlobPart[] = [], lector = r.body.getReader();
      for (let leido = 0; ;) {
        const { done, value } = await lector.read();
        if (done) break;
        partes.push(value); leido += value.length;
        if (total) setAvance(Math.min(99, Math.floor(leido / total * 100)));
      }
      const file = archivo(partes, titulo);
      setPdf(file); setAvance(null);
      await guardar(file);
    } catch { if (!signal.aborted) { setAvance(null); setError(true); } }
  }

  return <div className="descargar">
    <a className={pdf ? "btn" : "btn linea"} href={enlace} aria-disabled={avance !== null || undefined} onClick={e => {
      if (!esIphone() || !navigator.canShare?.({ files: [archivo(["%PDF-"], titulo)] })) return;
      e.preventDefault();
      if (pdf) { setError(false); guardar(pdf); } else if (avance === null) bajar();
    }}><Icono nombre="descargar" />{avance !== null ? `Descargando… ${avance}%` : pdf ? "Guardar PDF" : "Descargar PDF"}</a>
    {pdf && !error && <p className="nota" role="status">Tocá “Guardar PDF” y elegí “Guardar en Archivos”.</p>}
    {error && <Aviso tono="error">No se pudo descargar. Revisá la conexión y probá de nuevo.</Aviso>}</div>;
}
