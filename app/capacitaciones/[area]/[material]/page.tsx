import { cache } from "react";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Area } from "@prisma/client";
import { requireArea } from "@/lib/auth";
import { AREAS } from "@/lib/areas";
import { examenesDe } from "@/lib/examenes";
import { material as buscarMaterial } from "@/lib/publico";
import { Camino } from "@/app/ui/Ficha";
import Icono from "@/app/ui/Icono";
import { Cierre } from "../Leido";
import Visor from "./Visor";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ area: string; material: string }> };
const buscar = (slug: string) => AREAS.find(a => a.slug === slug);
// El título de la pestaña y la página usan la misma consulta.
const leer = cache((id: string, area: string) => /^[\w-]{1,64}$/.test(id) ? buscarMaterial(id, area as Area) : null);

export async function generateMetadata({ params }: Props) {
  const { area, material } = await params, info = buscar(area);
  // El de líderes no se anticipa: esta función corre antes de saber si la persona tiene permiso.
  const m = info && info.id !== "LIDERES" ? await leer(material, info.id) : null;
  return { title: m?.title ?? "Material de capacitación", ...(m?.description ? { description: m.description.slice(0, 160) } : {}) };
}

export default async function Page({ params }: Props) {
  const { area, material } = await params, info = buscar(area);
  if (!info) notFound();
  await requireArea(info.id);
  const m = await leer(material, info.id);
  if (!m) notFound();
  const examenes = examenesDe(m), src = `/pdf/${m.id}`;
  return <><Camino pasos={[["Capacitaciones", "/capacitaciones"], [info.nombre, `/capacitaciones/${area}`], [m.title, `/capacitaciones/${area}/${m.id}`]]} />
    <div className="encabezado lectura"><div className="in">
      <div><Link className="volver" href={`/capacitaciones/${area}`}><Icono nombre="anterior" />{info.nombre}</Link><h1>{m.title}</h1></div>
      <a className="btn linea" href={src} download={`${m.title}.pdf`}><Icono nombre="descargar" />Descargar PDF</a></div></div>
    <div className="lectura-cuerpo"><div className="in"><Visor src={src} /></div></div>
    <Cierre id={m.id} titulo={m.title} examenes={examenes} volver={`/capacitaciones/${area}`} /></>;
}
