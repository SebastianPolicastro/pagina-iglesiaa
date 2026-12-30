import { notFound } from "next/navigation";
import Link from "next/link";
import type { Area } from "@prisma/client";
import { db } from "@/lib/db";
import { requireArea } from "@/lib/auth";
import { AREAS } from "@/lib/areas";
import { escribir } from "@/lib/enlaces";
import { salirLideres } from "@/app/lideres/actions";
import BotonEnviar from "@/app/ui/BotonEnviar";
import { examenesDe } from "@/lib/examenes";
import { Camino } from "@/app/ui/Ficha";
import Cita from "@/app/ui/Cita";
import Encabezado from "@/app/ui/Encabezado";
import Icono from "@/app/ui/Icono";
import Vitral, { type Motivo } from "@/app/ui/Vitral";
import { Vacio } from "@/app/ui/Mensajes";
import NuevaPestana from "@/app/ui/NuevaPestana";
import Acciones from "./Acciones";
import { Leido, Sello } from "./Leido";
import Introduccion from "./Introduccion";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ area: string }> };
const CON_INTRODUCCION: Area[] = ["MIEMBROS", "LIDERES"];
// Las áreas sin video abren con un vitral y un versículo
const VITRALES: Partial<Record<Area, { motivo: Motivo; de: string; texto: string }>> = {
  ENCUENTRISTAS: { motivo: "fuego", de: "Jeremías 29:13", texto: "Me buscaréis y hallaréis, porque me buscaréis de todo vuestro corazón." },
  BAUTIZANTES: { motivo: "paloma", de: "2 Corintios 5:17", texto: "Si alguno está en Cristo, nueva criatura es." },
};
const buscar = (slug: string) => AREAS.find(x => x.slug === slug);

export async function generateMetadata({ params }: Props) {
  const info = buscar((await params).area);
  return info ? { title: `Capacitaciones para ${info.nombre.toLowerCase()}`, description: `${info.texto} en la iglesia Una Puerta a la Esperanza, en Boedo. PDF para leer o descargar y exámenes para ${info.nombre.toLowerCase()}.` } : { title: "Capacitaciones" };
}

export default async function Page({ params }: Props) {
  const info = buscar((await params).area);
  if (!info) notFound();
  const clave = info.id as Area;
  await requireArea(clave);
  const conVideo = CON_INTRODUCCION.includes(clave), vitral = VITRALES[clave];
  const lista = await db.material.findMany({ where: { area: clave }, orderBy: { date: "asc" } });
  return <><Camino pasos={[["Capacitaciones", "/capacitaciones"], [info.nombre, `/capacitaciones/${info.slug}`]]} />
    <Encabezado className={conVideo ? "con-video" : vitral ? "con-arco" : ""} titulo={info.nombre} bajada={lista.some(m => examenesDe(m).length) ? "Leé el material y después rendí el examen." : `${info.texto}.`}
      antes={<Link className="volver" href="/capacitaciones"><Icono nombre="anterior" />Capacitaciones</Link>}
      pie={clave === "LIDERES" && <form className="cerrar-lideres" action={salirLideres}><BotonEnviar className="btn linea chico" enviando="Cerrando…"><Icono nombre="salir" />Cerrar sesión</BotonEnviar></form>}>{vitral && <Vitral motivo={vitral.motivo} />}{conVideo && <Introduccion titulo={`Video de introducción a la capacitación de ${info.nombre.toLowerCase()}`} />}</Encabezado>
    <section className="seccion"><div className={vitral && !lista.length ? "in sin-material" : "in"}>
      {vitral && <Cita de={vitral.de}>{vitral.texto}</Cita>}
      {lista.length > 0 && <ul className="materiales">{lista.map(m => <li key={m.id}><Sello id={m.id} /><div className="material-texto"><h2>{m.title} <Leido id={m.id} /></h2>{m.description && <p>{m.description}</p>}</div>
        <Acciones id={m.id} titulo={m.title} examenes={examenesDe(m)} ver={`/capacitaciones/${info.slug}/${m.id}`} /></li>)}</ul>}
      {!lista.length && <Vacio titulo="Todavía no hay material cargado."><p>Si querés saber más, escribinos.</p>
        <div className="acciones"><a className="btn" href={escribir} target="_blank" rel="noreferrer"><Icono nombre="mensaje" />Escribinos<NuevaPestana /></a>
          <Link className="btn linea" href="/capacitaciones">Ver las otras capacitaciones</Link></div></Vacio>}
    </div></section></>;
}
