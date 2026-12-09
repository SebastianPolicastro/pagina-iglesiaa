import { notFound } from "next/navigation";
import type { Area } from "@prisma/client";
import { db } from "@/lib/db";
import { requireArea } from "@/lib/auth";
import { AREAS } from "@/lib/areas";
import { salirLideres } from "@/app/lideres/actions";
export const dynamic = "force-dynamic";
export default async function Page({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  const info = AREAS.find(x => x.slug === area);
  if (!info) notFound();
  const clave = info.id as Area;
  await requireArea(clave);
  const lista = await db.material.findMany({ where: { area: clave }, orderBy: { date: "asc" } });
  return <><section className="oscuro portada"><div className="in"><h1>Capacitaciones para {info.nombre.toLowerCase()}</h1><p className="bajada">Leé el material y después rendí el examen.</p></div></section>
    <section><div className="in">
    {clave === "LIDERES" && <form className="logout-lideres" action={salirLideres}><button className="btn linea chico">Cerrar sesión</button></form>}
    {lista.map(m => <div className="fila" key={m.id}><h2>{m.title}</h2><div>
      <a className="btn linea" href={`/pdf/${m.id}`} target="_blank">Ver PDF</a>
      {m.formUrl && <a className="btn" href={m.formUrl} target="_blank" rel="noreferrer">Realizar examen</a>}</div></div>)}
    {!lista.length && <p>Todavía no hay material cargado.</p>}</div></section></>;
}
