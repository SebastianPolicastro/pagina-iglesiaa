"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Icono from "@/app/ui/Icono";
import { anotar, claveLeido, useMarcas } from "./marcas";

// En la lista: señala los materiales que la persona ya leyó.
export function Leido({ id }: { id: string }) {
  return useMarcas()[claveLeido(id)]?.hecho ? <p className="leido"><Icono nombre="listo" />Leído</p> : null;
}

// Al final del material: lo marca como leído y vuelve a la lista.
export function TermineDeLeer({ id, volver, principal }: { id: string; volver: string; principal: boolean }) {
  const router = useRouter(), clave = claveLeido(id), leido = !!useMarcas()[clave]?.hecho;
  if (leido) return <div className="acciones"><p className="leido" role="status"><Icono nombre="listo" />Ya lo marcaste como leído</p>
    <Link className="btn linea" href={volver}>Volver a la lista</Link>
    <button className="btn texto" type="button" onClick={() => anotar(clave, {})}>Quitar la marca</button></div>;
  return <div className="acciones"><button className={principal ? "btn" : "btn linea"} type="button" onClick={() => { anotar(clave, { hecho: true }); router.push(volver); }}><Icono nombre="listo" />Terminé de leer</button>
    <p>Lo marca como leído y te lleva a la lista.</p></div>;
}
