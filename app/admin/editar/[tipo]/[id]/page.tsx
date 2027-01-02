import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { paraCampo } from "@/lib/fechas";
import { requireAdmin } from "@/lib/auth";
import { actualizar } from "../../../actions";
import { ERRORES } from "../../../avisos";
import { examenesDe } from "@/lib/examenes";
import Areas from "../../../Areas";
import Borrador from "../../../Borrador";
import Examenes from "../../../Examenes";
import BotonEnviar from "@/app/ui/BotonEnviar";
import Icono from "@/app/ui/Icono";
import { Aviso } from "@/app/ui/Mensajes";
export const metadata = { title: "Editar", robots: { index: false } };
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
    {error && ERRORES[error] && <Aviso tono="error">{ERRORES[error]}</Aviso>}
    <form className="formulario panel-form" action={actualizar}><input type="hidden" name="tipo" value={tipo} /><input type="hidden" name="id" value={id} /><input type="hidden" name="volver" value={volver} /><Borrador clave={`${tipo}:${id}`} />
      <div className="campo"><label htmlFor="titulo">Título</label><input id="titulo" name="title" maxLength={160} pattern=".*\S.*" title="Escribí un título" defaultValue={(m ?? p ?? e)!.title} required /></div>
      {m && <><div className="campo"><label htmlFor="descripcion">Descripción (opcional)</label><textarea id="descripcion" name="description" rows={5} maxLength={1000} defaultValue={m.description ?? ""} /></div>
        <Areas actual={m.area} />
        <Examenes actuales={examenesDe(m)} /></>}
      {p && <div className="campo"><label htmlFor="texto">Texto</label><textarea id="texto" name="body" rows={10} maxLength={10000} defaultValue={p.body} required /></div>}
      {e?.serie && <p>Este evento se repite. Lo que cambies acá vale solo para esta fecha.</p>}
      {e && <><div className="campo"><label htmlFor="inicio">Fecha y hora</label><input id="inicio" type="datetime-local" name="start" defaultValue={paraCampo(e.start)} required /></div>
          <div className="campo"><label htmlFor="editar-fin">Termina (opcional)</label><input id="editar-fin" type="datetime-local" name="end" defaultValue={e.end ? paraCampo(e.end) : ""} /></div>
          <div className="campo"><label htmlFor="editar-lugar">Lugar (vacío: Cochabamba 3116, Boedo)</label><input id="editar-lugar" name="place" maxLength={160} defaultValue={e.place ?? ""} /></div>
        <div className="campo"><label htmlFor="nota">Descripción corta</label><input id="nota" name="body" maxLength={1000} defaultValue={e.note} /></div></>}
      <div className="acciones"><BotonEnviar enviando="Guardando…">Guardar cambios</BotonEnviar><a className="btn linea" href={volver}>Cancelar</a></div></form></div></section>;
}
