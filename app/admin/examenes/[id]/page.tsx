import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { aciertos, estadoDe } from "@/lib/examen.mjs";
import { fechaBreve } from "@/lib/fechas";
import { DIAS_EN_PAPELERA } from "@/lib/papelera";
import { preguntasDe } from "@/lib/turno";
import Icono from "@/app/ui/Icono";
import { borrarUno } from "../../actions";
import { Confirmar } from "../../Controles";
import { borrarTurno } from "../actions";
import { Crear, Mandar } from "../Codigos";
export const metadata = { title: "Examen", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PaginaExamen({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const e = /^[\w-]{1,64}$/.test(id) ? await db.exam.findUnique({ where: { id }, include: { turns: { orderBy: [{ startedAt: "desc" }, { createdAt: "asc" }, { id: "asc" }] } } }) : null;
  if (!e) notFound();
  const sinUsar = e.turns.filter(t => !t.startedAt), usados = e.turns.filter(t => t.startedAt);
  return <section className="panel"><div className="in panel-examen-uno">
    <Link className="volver" href="/admin/examenes"><Icono nombre="anterior" />Exámenes</Link>
    <div className="panel-cabeza"><h1>{e.title}</h1>
      <form className="acc"><input type="hidden" name="tipo" value="examen" /><input type="hidden" name="volver" value="/admin/examenes" />
        <a className="btn texto" href={`/admin/examenes/${id}/editar`}>Editar</a>
        <Confirmar accion={borrarUno.bind(null, id)} titulo={`¿Eliminar “${e.title}”?`} mensaje={`Los códigos dejan de servir. Podés recuperarlo con sus notas desde la Papelera durante ${DIAS_EN_PAPELERA} días.`} className="btn texto quitar">Eliminar</Confirmar></form></div>
    <div className="panel-lista"><h2>Notas</h2>
      {usados.map(t => {
        const preguntas = preguntasDe(t), listo = estadoDe(t) === "terminado";
        return <form className="item" key={t.id}><div className="info">{listo ? <a href={`/admin/examenes/${id}/${t.id}`} aria-label={`Ver las respuestas de ${t.name}`}><b>{t.name}</b></a> : <b>{t.name}</b>}<small>{fechaBreve(t.startedAt!)}</small></div>
          <b className="nota">{listo ? `${aciertos(preguntas, t.answers)} de ${preguntas.length}` : "Rindiendo"}</b>
          <Confirmar accion={borrarTurno.bind(null, t.id)} titulo={`¿Eliminar la nota de ${t.name}?`} mensaje="Se borra del todo. Para que rinda otra vez, dale un código nuevo." className="btn texto quitar" aria-label={`Eliminar la nota de ${t.name}`}>Eliminar</Confirmar></form>;
      })}
      {!usados.length && <p className="suave">Todavía no rindió nadie.</p>}</div>
    <div className="panel-lista"><h2>Códigos sin usar</h2>
      <p className="suave">Uno por persona. Cada código sirve para un solo intento.</p>
      <Crear examen={id} />
      {sinUsar.map(t => <form className="item" key={t.id}><div className="info"><b className="examen-codigo">{t.code}</b>{t.sentAt && <small>Ya lo mandaste</small>}</div>
        <Mandar id={t.id} codigo={t.code} examen={e.title} mandado={!!t.sentAt} />
        <Confirmar accion={borrarTurno.bind(null, t.id)} titulo={`¿Eliminar el código ${t.code}?`} mensaje="Quien lo tenga ya no va a poder entrar." className="btn texto quitar" aria-label={`Eliminar el código ${t.code}`}>Eliminar</Confirmar></form>)}</div>
  </div></section>;
}
