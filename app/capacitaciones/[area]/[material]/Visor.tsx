"use client";
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Aviso } from "@/app/ui/Mensajes";
import { dondeQuedo, recordar } from "@/lib/lectura.mjs";

type Documento = { doc: PDFDocumentProxy; proporcion: string };
type Abierto = Documento & { vertical: boolean };

// El plan gratuito del almacenamiento cuenta las lecturas: con tramos de 512 KB, leer un libro entero usa la cuarta parte que con 128 KB.
const PARTE = 524288;
// Pide un tramo del archivo. En el celular la señal se corta por momentos: prueba tres veces o, con `alEsperar`, avisa y sigue hasta que vuelva.
// Si el servidor responde con el archivo entero, `total` queda vacío.
async function pedir(src: string, desde: number, hasta: number, signal: AbortSignal, alEsperar?: () => void) {
  for (let intento = 1; ; intento++) {
    let estado = 0;
    try {
      const r = await fetch(src, { headers: { Range: `bytes=${desde}-${hasta - 1}` }, signal });
      estado = r.status;
      if (!r.ok) throw new Error(`El PDF respondió ${estado}`);
      return { datos: new Uint8Array(await r.arrayBuffer()), total: estado === 206 ? Number(r.headers.get("content-range")?.split("/")[1]) || 0 : 0 };
    } catch (e) {
      // Un 4xx quiere decir que el archivo no está: insistir no sirve.
      if (signal.aborted || (estado >= 400 && estado < 500) || (intento >= 3 && !alEsperar)) throw e;
      if (intento >= 3) alEsperar?.();
      await new Promise(r => setTimeout(r, Math.min(intento * 800, 3000)));
    }
  }
}

// La página en la que quedó se guarda solo en este teléfono. Si no deja guardar, el visor anda igual.
const PAGINAS = "paginas";
const guardadas = () => { try { return localStorage.getItem(PAGINAS) ?? "{}"; } catch { return "{}"; } };
const guardar = (src: string, pagina: number, total: number) => { try { localStorage.setItem(PAGINAS, recordar(guardadas(), src, pagina, total)); } catch { /* sigue sin recordar */ } };

// Muestra el PDF pidiendo solo las partes que hacen falta: la primera página aparece sin bajar el archivo entero.
export default function Visor({ src }: { src: string }) {
  const [documento, setDocumento] = useState<Abierto | null>(null), [error, setError] = useState(false), [actual, setActual] = useState(1), [cortado, setCortado] = useState(false);
  const [seguir, setSeguir] = useState<number | null>(null), hojas = useRef<HTMLDivElement>(null);
  const cuantas = documento?.doc.numPages;
  // Lo guardado no se pisa mientras se ofrece seguir. Si pasa la segunda página, eligió leer desde el principio.
  const ofrecer = seguir !== null && actual <= 2;
  useEffect(() => { if (cuantas && !ofrecer) guardar(src, actual, cuantas); }, [src, actual, cuantas, ofrecer]);
  useEffect(() => {
    let vivo = true, cerrar = () => {};
    const corte = new AbortController();
    const fallar = (e: unknown) => { if (vivo) { console.error("No se pudo mostrar el PDF", e); setError(true); } };
    (async () => {
      const [pdfjs, inicio] = await Promise.all([import("pdfjs-dist/legacy/build/pdf.mjs"), pedir(src, 0, PARTE, corte.signal)]);
      if (!vivo) return;
      pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      // Los archivos de /pdfjs/ son de la misma versión que la biblioteca: si se actualiza, hay que copiarlos de nuevo.
      class Partes extends pdfjs.PDFDataRangeTransport {
        async requestDataRange(desde: number, hasta: number) {
          // A mitad de la lectura se insiste todo lo que haga falta: si no, se perdería la página en la que estaba.
          try { const { datos } = await pedir(src, desde, hasta, corte.signal, () => setCortado(true)); setCortado(false); this.onDataRange(desde, datos); } catch (e) { fallar(e); }
        }
      }
      const origen = inicio.total ? { range: new Partes(inicio.total, inicio.datos) } : { data: inicio.datos };
      const tarea = pdfjs.getDocument({ ...origen, rangeChunkSize: PARTE, disableAutoFetch: true, disableStream: true, useWasm: false, wasmUrl: "/pdfjs/", standardFontDataUrl: "/pdfjs/" });
      cerrar = () => { tarea.destroy().catch(() => {}); };
      const doc = await tarea.promise, { width, height } = (await doc.getPage(1)).getViewport({ scale: 1 });
      if (!vivo) return;
      setSeguir(dondeQuedo(guardadas(), src, doc.numPages));
      setDocumento({ doc, proporcion: `${width} / ${height}`, vertical: height > width });
    })().catch(fallar);
    return () => { vivo = false; corte.abort(); cerrar(); };
  }, [src]);

  const espera = cortado ? "Sin conexión. Probando de nuevo…" : "";
  if (error) return <Aviso tono="error">No se pudo mostrar el material acá. <a href={src} target="_blank">Abrir el PDF</a></Aviso>;
  if (!documento) return <div className="visor-espera" role="status"><div className="progreso" />{espera || "Abriendo el material…"}</div>;
  const { doc, proporcion, vertical } = documento, total = doc.numPages;
  const ir = (pagina: number) => {
    setSeguir(null);
    const hoja = hojas.current!.children[pagina - 1] as HTMLElement;
    hoja.scrollIntoView({ behavior: "instant", block: hoja.offsetHeight < window.innerHeight ? "center" : "start" });
  };
  return <div className={vertical ? "visor vertical" : "visor"} ref={hojas}>
    {Array.from({ length: total }, (_, i) => <Pagina key={i} doc={doc} proporcion={proporcion} numero={i + 1} total={total} alVer={setActual} />)}
    <div className="visor-cuenta">{espera ? <span aria-hidden="true">{espera}</span>
      : ofrecer ? <button type="button" onClick={() => ir(seguir)}>Seguir en la página {seguir}</button>
      : <label><select aria-label="Ir a la página" value={actual} onChange={e => ir(Number(e.target.value))}>{Array.from({ length: total }, (_, i) => <option key={i}>{i + 1}</option>)}</select><span>/ {total}</span></label>}</div>
    <p className="oculto" role="status">{espera}</p></div>;
}

function Pagina({ doc, proporcion, numero, total, alVer }: Documento & { numero: number; total: number; alVer: (n: number) => void }) {
  const caja = useRef<HTMLDivElement>(null), lienzo = useRef<HTMLCanvasElement>(null);
  const [cerca, setCerca] = useState(false), [medida, setMedida] = useState(proporcion), [falla, setFalla] = useState(false), [texto, setTexto] = useState<string | null>(null);
  useEffect(() => {
    // Se dibujan la página a la vista y las vecinas; las que quedan lejos se sueltan para no llenar la memoria del celular.
    const vecinas = new IntersectionObserver(([e]) => setCerca(e.isIntersecting), { rootMargin: "100% 0px" });
    const centro = new IntersectionObserver(([e]) => { if (e.isIntersecting) alVer(numero); }, { rootMargin: "-50% 0px" });
    vecinas.observe(caja.current!); centro.observe(caja.current!);
    return () => { vecinas.disconnect(); centro.disconnect(); };
  }, [numero, alVer]);
  useEffect(() => {
    if (!cerca) return;
    let vivo = true, cortar = () => {};
    (async () => {
      const pagina = await doc.getPage(numero);
      if (!vivo || !lienzo.current) return;
      const base = pagina.getViewport({ scale: 1 });
      setMedida(`${base.width} / ${base.height}`);
      // Con margen para que al acercar con los dedos se siga leyendo
      const ancho = Math.min(1800, Math.max(1400, caja.current!.clientWidth * window.devicePixelRatio));
      const viewport = pagina.getViewport({ scale: ancho / base.width });
      lienzo.current.width = viewport.width; lienzo.current.height = viewport.height;
      const dibujo = pagina.render({ canvas: lienzo.current, viewport });
      cortar = () => { dibujo.cancel(); };
      await dibujo.promise;
      // El mismo contenido como texto, para lectores de pantalla. Un escaneo no lo tiene: vuelve vacío.
      const { items } = await pagina.getTextContent();
      if (vivo) setTexto(items.map(x => "str" in x ? x.str + (x.hasEOL ? "\n" : "") : "").join("").trim());
    })().catch(() => { if (vivo) setFalla(true); });
    return () => { vivo = false; cortar(); setFalla(false); };
  }, [cerca, doc, numero]);
  return <div className="visor-pagina" ref={caja} style={{ aspectRatio: medida }}>
    {cerca && <canvas ref={lienzo} role="img" aria-label={`Página ${numero} de ${total}${texto === "" ? ", es una imagen sin texto" : ""}`} />}
    {texto && <div className="oculto">{texto}</div>}
    {falla && <p>No se pudo cargar la página {numero}. Revisá la conexión y volvé a esta página.</p>}</div>;
}
