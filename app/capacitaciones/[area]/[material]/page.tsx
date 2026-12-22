import { notFound } from "next/navigation";
import Link from "next/link";
import type { Area } from "@prisma/client";
import { db } from "@/lib/db";
import { requireArea } from "@/lib/auth";
import { AREAS } from "@/lib/areas";
import { examenesDe } from "@/lib/examenes";
import Icono from "@/app/ui/Icono";
import Acciones from "../Acciones";
import { TermineDeLeer } from "../Leido";
import Visor from "./Visor";

export const metadata = { title: "Material de capacitación" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ area: string; material: string }> }) {
  const { area, material } = await params, info = AREAS.find(a => a.slug === area);
  if (!info || !/^[\w-]{1,64}$/.test(material)) notFound();
  await requireArea(info.id);
  const m = await db.material.findFirst({ where: { id: material, area: info.id as Area } });
  if (!m) notFound();
  const examenes = examenesDe(m), src = `/pdf/${m.id}`;
  return <><div className="encabezado lectura"><div className="in">
      <div><Link className="volver" href={`/capacitaciones/${area}`}><Icono nombre="anterior" />Capacitaciones para {info.nombre.toLowerCase()}</Link><h1>{m.title}</h1></div>
      <a className="btn linea" href={src} download={`${m.title}.pdf`}><Icono nombre="archivo" />Descargar PDF</a></div></div>
    <div className="lectura-cuerpo"><div className="in"><Visor src={src} /></div></div>
    <section className="in lectura-examen"><h2>¿Terminaste de leer?</h2>
      {examenes.length > 0 && <Acciones id={m.id} titulo={m.title} examenes={examenes} />}
      <TermineDeLeer id={m.id} volver={`/capacitaciones/${area}`} principal={!examenes.length} /></section></>;
}
