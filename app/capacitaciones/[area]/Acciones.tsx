"use client";
import Link from "next/link";
import Icono from "@/app/ui/Icono";
import { APARTE } from "@/app/ui/NuevaPestana";
import { anotar, useMarcas } from "./marcas";

// Google Forms no le avisa al sitio cuando alguien termina. Por eso, al volver, se pregunta. Los exámenes propios (`propios`) se marcan solos.
export default function Acciones({ id, titulo, examenes, propios, ver }: { id: string; titulo: string; examenes: string[]; propios: string[]; ver?: string }) {
  const estados = useMarcas(), cuantos = examenes.length + propios.length;
  const lista = examenes.map((url, i) => ({ url, clave: examenes.indexOf(url) === i ? `${id} ${url}` : `${id} ${url} ${i + 1}`, enlace: `examen-${id}-${i}`, nombre: cuantos > 1 ? `examen ${i + 1}` : "examen" }));
  const responder = (clave: string, enlace: string, hecho: boolean) => { anotar(clave, { hecho }); document.getElementById(enlace)?.focus(); };
  return <>
    <div className={`acciones${cuantos > 1 ? " varios" : ""}`}>
      {ver && <Link className={cuantos ? "btn linea arena" : "btn"} href={ver} prefetch={false} aria-label={`Ver PDF: ${titulo}`}>Ver PDF</Link>}
      {lista.map(({ url, clave, enlace, nombre }) => {
        const hecho = !!estados[clave]?.hecho, texto = hecho ? `E${nombre.slice(1)} realizado` : `Realizar ${nombre}`;
        return <a className={hecho ? "btn hecho" : "btn"} id={enlace} key={clave} href={url} target="_blank" rel="noreferrer" aria-label={`${texto}: ${titulo}${APARTE}`} onClick={() => anotar(clave, { hecho, abierto: true })}>
          <Icono nombre={hecho ? "listo" : "examen"} />{texto}</a>;
      })}
      {propios.map((examen, i) => {
        const hecho = !!estados[`${id} ${examen}`]?.hecho, nombre = cuantos > 1 ? `xamen ${examenes.length + i + 1}` : "xamen", texto = hecho ? `E${nombre} realizado` : `Realizar e${nombre}`;
        return <Link className={hecho ? "btn hecho" : "btn"} key={examen} href="/examen" prefetch={false} aria-label={`${texto}: ${titulo}`}><Icono nombre={hecho ? "listo" : "examen"} />{texto}</Link>;
      })}</div>
    {lista.filter(({ clave }) => estados[clave]?.abierto).map(({ clave, enlace, nombre }) => <div className="examen-pregunta" key={clave}>
      <p role="status">¿Ya enviaste el {nombre}?</p>
      <button className="btn chico" type="button" onClick={() => responder(clave, enlace, true)}>Sí, ya lo envié</button>
      <button className="btn texto" type="button" onClick={() => responder(clave, enlace, false)}>Todavía no</button></div>)}
  </>;
}
