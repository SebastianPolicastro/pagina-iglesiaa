import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { actualizar } from "../../../actions";
import Areas from "../../../Areas";
import BotonEnviar from "@/app/ui/BotonEnviar";
import Icono from "@/app/ui/Icono";
import { Aviso } from "@/app/ui/Mensajes";
export const metadata = { title: "Editar" };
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
  const { error } = await searchParams;
  return <section className="panel"><div className="in panel-editar">
    <a className="volver" href={volver}><Icono nombre="anterior" />Volver a Gestión</a>
    <h1>Editar {tipo}</h1>
    {error && <Aviso tono="error">Ese link no es de Google Forms.</Aviso>}
    <form className="formulario panel-form" action={actualizar}><input type="hidden" name="tipo" value={tipo} /><input type="hidden" name="id" value={id} /><input type="hidden" name="volver" value={volver} />
      <div className="campo"><label htmlFor="titulo">Título</label><input id="titulo" name="title" maxLength={160} defaultValue={(m ?? p ?? e)!.title} required /></div>
      {m && <><div className="campo"><label htmlFor="descripcion">Descripción (opcional)</label><textarea id="descripcion" name="description" rows={5} maxLength={1000} defaultValue={m.description ?? ""} /></div>
        <Areas actual={m.area} />
        <div className="campo"><label htmlFor="examen">Link del examen (Google Forms)</label><input id="examen" type="url" name="formUrl" defaultValue={m.formUrl ?? ""} /></div></>}
      {p && <div className="campo"><label htmlFor="texto">Texto</label><textarea id="texto" name="body" rows={10} maxLength={10000} defaultValue={p.body} required /></div>}
      {e && <><div className="campo"><label htmlFor="inicio">Fecha y hora</label><input id="inicio" type="datetime-local" name="start" defaultValue={local(e.start)} required /></div>
        <div className="campo"><label htmlFor="nota">Descripción corta</label><input id="nota" name="body" maxLength={1000} defaultValue={e.note} /></div></>}
      <div className="acciones"><BotonEnviar enviando="Guardando…">Guardar cambios</BotonEnviar><a className="btn linea" href={volver}>Cancelar</a></div></form></div></section>;
}
