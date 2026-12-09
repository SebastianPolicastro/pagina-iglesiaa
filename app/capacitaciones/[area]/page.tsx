import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireArea } from "@/lib/auth";
export default async function Page({ params }: { params: Promise<{ area: string }> }) {
  const { area } = await params;
  if (area !== "miembros" && area !== "lideres") notFound();
  const clave = area === "lideres" ? "LIDERES" as const : "MIEMBROS" as const;
  await requireArea(clave);
  const lista = await db.material.findMany({ where: { area: clave }, orderBy: { date: "asc" } });
  return <><section className="oscuro portada"><div className="in"><h1>Capacitaciones para {area === "lideres" ? "líderes" : "miembros"}</h1><p className="bajada">Leé el material y después rendí el examen.</p></div></section>
    <section><div className="in">
    {lista.map(m => <div className="fila" key={m.id}><h2>{m.title}</h2><div>
      <a className="btn linea" href={`/pdf/${m.id}`} target="_blank">Ver PDF</a>
      {m.formUrl && <a className="btn" href={m.formUrl} target="_blank" rel="noreferrer">Realizar examen</a>}</div></div>)}
    {!lista.length && <p>Todavía no hay material cargado.</p>}</div></section></>;
}
