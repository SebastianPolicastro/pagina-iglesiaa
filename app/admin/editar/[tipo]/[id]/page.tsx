import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AREAS } from "@/lib/areas";
import { actualizar } from "../../../actions";
const local = (d: Date) => d.toLocaleString("sv-SE", { timeZone: "America/Argentina/Buenos_Aires" }).slice(0, 16).replace(" ", "T");
export default async function Editar({ params, searchParams }: { params: Promise<{ tipo: string; id: string }>; searchParams: Promise<{ error?: string }> }) {
  await requireAdmin();
  const { tipo, id } = await params;
  if (!/^(material|anuncio|evento)$/.test(tipo) || !/^[\w-]{1,64}$/.test(id)) notFound();
  const volver = `/admin?tab=${tipo === "material" ? "material" : tipo === "anuncio" ? "anuncios" : "eventos"}`;
  const m = tipo === "material" ? await db.material.findUnique({ where: { id } }) : null;
  const p = tipo === "anuncio" ? await db.post.findUnique({ where: { id } }) : null;
  const e = tipo === "evento" ? await db.event.findUnique({ where: { id } }) : null;
  if (!m && !p && !e) notFound();
  return <section><div className="in angosto"><h1>Editar</h1>
    {(await searchParams).error && <p role="alert">Ese link no es de Google Forms.</p>}
    <form className="card" action={actualizar}><input type="hidden" name="tipo" value={tipo} /><input type="hidden" name="id" value={id} /><input type="hidden" name="volver" value={volver} />
      <label>Título<input name="title" defaultValue={(m ?? p ?? e)!.title} required /></label>
      {m && <><p>¿Para quién es?</p><fieldset className="opciones">{AREAS.map(a => <label key={a.id}><input type="radio" name="area" value={a.id} defaultChecked={m.area === a.id} />{a.nombre}</label>)}</fieldset>
        <label>Link del examen (Google Forms)<input type="url" name="formUrl" defaultValue={m.formUrl ?? ""} /></label></>}
      {p && <label>Texto<textarea name="body" rows={6} maxLength={10000} defaultValue={p.body} required /></label>}
      {e && <><label>Fecha y hora<input type="datetime-local" name="start" defaultValue={local(e.start)} required /></label>
        <label>Descripción corta<input name="body" maxLength={1000} defaultValue={e.note} /></label></>}
      <button className="btn">Guardar cambios</button><a className="btn linea" href={volver}>Cancelar</a></form></div></section>;
}
