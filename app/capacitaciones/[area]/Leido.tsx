"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icono from "@/app/ui/Icono";
import Acciones from "./Acciones";
import { anotar, claveLeido, useMarcas } from "./marcas";

const useLeido = (id: string) => !!useMarcas()[claveLeido(id)]?.hecho;

// En la lista: un sello delante de cada material, que se enciende cuando la persona ya lo leyó.
export function Sello({ id }: { id: string }) {
  const leido = useLeido(id);
  return <span className={leido ? "sello leido" : "sello"} aria-hidden="true"><Icono nombre={leido ? "listo" : "archivo"} /></span>;
}
export function Leido({ id }: { id: string }) {
  return useLeido(id) ? <span className="etiqueta-leido">Leído</span> : null;
}

// Al final del material: ofrece el examen, si tiene, y marcarlo como leído, que vuelve solo a la lista.
export function Cierre({ id, titulo, examenes, propios, volver }: { id: string; titulo: string; examenes: string[]; propios: string[]; volver: string }) {
  const router = useRouter(), leido = useLeido(id), clave = claveLeido(id), hayExamen = examenes.length + propios.length > 0;
  return <section className="in cierre"><Sello id={id} />
    <h2>{leido ? "Ya leíste este material" : "¿Terminaste de leer?"}</h2>
    <p>{leido ? "Quedó marcado como leído en este dispositivo." : hayExamen ? "Rendí el examen ahora, o marcalo como leído y rendilo cuando quieras." : "Marcalo como leído y volvés a la lista."}</p>
    <div className="cierre-botones">
      {hayExamen && <Acciones id={id} titulo={titulo} examenes={examenes} propios={propios} />}
      {leido ? <Link className={hayExamen ? "btn linea arena" : "btn"} href={volver}>Volver a la lista</Link>
        : <button className={hayExamen ? "btn linea arena" : "btn"} type="button" onClick={() => { anotar(clave, { hecho: true }); router.push(volver); }}><Icono nombre="listo" />Terminé de leer</button>}</div>
    {leido && <button className="btn texto" type="button" onClick={() => anotar(clave, {})}>Quitar la marca de leído</button>}</section>;
}
