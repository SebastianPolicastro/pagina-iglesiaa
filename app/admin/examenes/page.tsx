import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { estadoDe } from "@/lib/examen.mjs";
import { preguntasDe } from "@/lib/turno";
import BotonEnviar from "@/app/ui/BotonEnviar";
import Icono from "@/app/ui/Icono";
import { Aviso, Vacio } from "@/app/ui/Mensajes";
import { salir } from "../actions";
import { ERRORES, esConfirmacion } from "../avisos";
import Pestanas from "../Pestanas";
export const metadata = { title: "Exámenes", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PaginaExamenes({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin();
  const { ok, error } = await searchParams;
  const lista = await db.exam.findMany({ orderBy: { createdAt: "desc" }, include: { turns: { select: { startedAt: true, deadline: true, finishedAt: true } } } });
  return <section className="panel"><div className="in">
    <div className="panel-cabeza"><h1>Gestión</h1><form action={salir}><BotonEnviar className="btn linea chico" enviando="Cerrando…"><Icono nombre="salir" />Cerrar sesión</BotonEnviar></form></div>
    {esConfirmacion(ok) && <Aviso tono="listo">{ok}</Aviso>}
    {error && ERRORES[error] && <Aviso tono="error">{ERRORES[error]}</Aviso>}
    <Pestanas actual="examenes" />
    <div className="panel-lista">
      <div className="panel-buscar examenes-cabeza"><h2>Exámenes</h2><Link className="btn chico" href="/admin/examenes/nuevo"><Icono nombre="mas" />Nuevo examen</Link></div>
      {lista.map(e => {
        const preguntas = preguntasDe(e).length, rindieron = e.turns.filter(t => estadoDe(t) === "terminado").length;
        return <a className="item examen-fila" key={e.id} href={`/admin/examenes/${e.id}`}><div className="info"><b>{e.title}</b><small>{preguntas} {preguntas === 1 ? "pregunta" : "preguntas"}, {e.minutes} min</small></div>
          <small>{rindieron === 1 ? "Rindió 1" : `Rindieron ${rindieron}`}</small><Icono nombre="siguiente" /></a>;
      })}
      {!lista.length && <Vacio titulo="Todavía no hay exámenes." />}
    </div>
  </div></section>;
}
