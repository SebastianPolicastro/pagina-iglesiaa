"use client";
import { useSyncExternalStore } from "react";
import Link from "next/link";
import Icono from "@/app/ui/Icono";

// Google Forms no le avisa al sitio cuando alguien termina. Por eso, al volver, se pregunta, y la respuesta queda guardada en este dispositivo.
type Estado = { abierto?: boolean; hecho?: boolean };
const CLAVE = "examenes", CAMBIO = "examenes-cambio";
let memoria = "{}";
const leer = () => { try { return localStorage.getItem(CLAVE) ?? "{}"; } catch { return memoria; } };
const interpretar = (texto: string): Record<string, Estado> => { try { return JSON.parse(texto) ?? {}; } catch { return {}; } };
const anotar = (id: string, estado: Estado) => {
  memoria = JSON.stringify({ ...interpretar(leer()), [id]: estado });
  try { localStorage.setItem(CLAVE, memoria); } catch { /* Sin almacenamiento, vale mientras la página esté abierta. */ }
  window.dispatchEvent(new Event(CAMBIO));
};
const escuchar = (avisar: () => void) => {
  window.addEventListener("storage", avisar); window.addEventListener(CAMBIO, avisar);
  return () => { window.removeEventListener("storage", avisar); window.removeEventListener(CAMBIO, avisar); };
};

export default function Acciones({ id, titulo, examenes, ver }: { id: string; titulo: string; examenes: string[]; ver?: string }) {
  const estados = interpretar(useSyncExternalStore(escuchar, leer, () => "{}"));
  const lista = examenes.map((url, i) => ({ url, clave: examenes.indexOf(url) === i ? `${id} ${url}` : `${id} ${url} ${i + 1}`, enlace: `examen-${id}-${i}`, nombre: examenes.length > 1 ? `examen ${i + 1}` : "examen" }));
  const responder = (clave: string, enlace: string, hecho: boolean) => { anotar(clave, { hecho }); document.getElementById(enlace)?.focus(); };
  return <>
    <div className={`acciones${examenes.length > 1 ? " varios" : ""}`}>
      {ver && <Link className="btn linea" href={ver} prefetch={false} aria-label={`Ver PDF: ${titulo}`}><Icono nombre="archivo" />Ver PDF</Link>}
      {lista.map(({ url, clave, enlace, nombre }) => {
        const hecho = !!estados[clave]?.hecho, texto = hecho ? `E${nombre.slice(1)} realizado` : `Realizar ${nombre}`;
        return <a className={hecho ? "btn hecho" : "btn"} id={enlace} key={clave} href={url} target="_blank" rel="noreferrer" aria-label={`${texto}: ${titulo}`} onClick={() => anotar(clave, { hecho, abierto: true })}>
          <Icono nombre={hecho ? "listo" : "examen"} />{texto}</a>;
      })}</div>
    {lista.filter(({ clave }) => estados[clave]?.abierto).map(({ clave, enlace, nombre }) => <div className="examen-pregunta" key={clave}>
      <p role="status">¿Ya enviaste el {nombre}?</p>
      <button className="btn chico" type="button" onClick={() => responder(clave, enlace, true)}>Sí, ya lo envié</button>
      <button className="btn texto" type="button" onClick={() => responder(clave, enlace, false)}>Todavía no</button></div>)}
  </>;
}
