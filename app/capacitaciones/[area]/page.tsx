import { notFound } from "next/navigation";
import Link from "next/link";
import type { Area } from "@prisma/client";
import { db } from "@/lib/db";
import { requireArea } from "@/lib/auth";
import { AREAS } from "@/lib/areas";
import { salirLideres } from "@/app/lideres/actions";
import BotonEnviar from "@/app/ui/BotonEnviar";
import Encabezado from "@/app/ui/Encabezado";
import Icono from "@/app/ui/Icono";
import { Vacio } from "@/app/ui/Mensajes";
import Vano from "@/app/ui/Vano";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ area: string }> };
const buscar = (slug: string) => AREAS.find(x => x.slug === slug);

export async function generateMetadata({ params }: Props) {
  const info = buscar((await params).area);
  return { title: info ? `Capacitaciones para ${info.nombre.toLowerCase()}` : "Capacitaciones" };
}

export default async function Page({ params }: Props) {
  const info = buscar((await params).area);
  if (!info) notFound();
  const clave = info.id as Area;
  await requireArea(clave);
  const lista = await db.material.findMany({ where: { area: clave }, orderBy: { date: "asc" } });
  return <><Encabezado className="con-vano" titulo={`Capacitaciones para ${info.nombre.toLowerCase()}`} bajada="Leé el material y después rendí el examen."
      antes={<Link className="volver" href="/capacitaciones"><Icono nombre="anterior" />Capacitaciones</Link>}><Vano /></Encabezado>
    <section className="seccion"><div className="in">
      {clave === "LIDERES" && <form className="cerrar-lideres" action={salirLideres}><BotonEnviar className="btn linea chico" enviando="Cerrando…"><Icono nombre="salir" />Cerrar sesión</BotonEnviar></form>}
      {lista.length > 0 && <ul className="materiales">{lista.map(m => <li key={m.id}><div className="material-texto"><h2>{m.title}</h2>{m.description && <p>{m.description}</p>}</div><div className="acciones">
        <a className="btn linea" href={`/pdf/${m.id}`} target="_blank" aria-label={`Ver PDF: ${m.title}`}><Icono nombre="archivo" />Ver PDF</a>
        {m.formUrl && <a className="btn" href={m.formUrl} target="_blank" rel="noreferrer" aria-label={`Realizar examen: ${m.title}`}><Icono nombre="examen" />Realizar examen</a>}</div></li>)}</ul>}
      {!lista.length && <Vacio titulo="Todavía no hay material cargado."><p><Link href="/capacitaciones">Ver las otras capacitaciones</Link></p></Vacio>}
    </div></section></>;
}
