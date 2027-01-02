"use client";
import { useState } from "react";
import Icono from "./Icono";

// Abre el menú del teléfono, donde está WhatsApp. Si el navegador no lo tiene, copia el link. Sin JavaScript, lleva a la página que se comparte.
export default function Compartir({ ruta, texto, que }: { ruta: string; texto: string; que: string }) {
  const [copiado, setCopiado] = useState(false);
  async function compartir(e: React.MouseEvent<HTMLAnchorElement>) {
    if (!navigator.share && !navigator.clipboard) return;
    e.preventDefault();
    const url = new URL(ruta, location.origin).href;
    if (navigator.share) { try { return await navigator.share({ text: texto, url }); } catch (error) { if ((error as Error).name === "AbortError") return; } }
    try { await navigator.clipboard.writeText(`${texto}\n${url}`); setCopiado(true); setTimeout(() => setCopiado(false), 3000); } catch { location.assign(url); }
  }
  return <a className="agendar compartir" href={ruta} rel="nofollow" onClick={compartir}><Icono nombre={copiado ? "listo" : "compartir"} /><span role="status">{copiado ? "Link copiado" : "Compartir"}</span><span className="oculto"> {que}</span></a>;
}
