import Link from "next/link";
import Acceso from "@/app/ui/Acceso";
import BotonEnviar from "@/app/ui/BotonEnviar";
import { despertar } from "@/lib/db";
import { aciertos, estadoDe } from "@/lib/examen.mjs";
import { preguntasDe, turnoActual } from "@/lib/turno";
import { empezar, salirDelExamen } from "./actions";
import Correccion from "./Correccion";
import Entrar, { OtroCodigo } from "./Entrar";
import Marcar from "./Marcar";
import Rendir from "./Rendir";
export const metadata = { title: "Examen", robots: { index: false } };
export const dynamic = "force-dynamic";

const cuantas = (n: number) => n === 1 ? "1 pregunta" : `${n} preguntas`;
export default async function PaginaExamen() {
  const t = await turnoActual();
  if (!t?.name) { despertar(); return <Acceso titulo="Examen" bajada="El código te lo da quien te toma el examen."><Entrar /></Acceso>; }
  const { exam } = t, estado = estadoDe(t), preguntas = preguntasDe(t);
  if (estado === "sin empezar") return <OtroCodigo actual={t.code}><Acceso titulo={exam.title} bajada={`${t.name}, son ${cuantas(exam.ask ?? preguntasDe(exam).length)} y tenés ${exam.minutes === 1 ? "1 minuto" : `${exam.minutes} minutos`}.`}>
    <form className="formulario" action={empezar}><p>Hay un solo intento, y el tiempo no se detiene aunque cierres la página.</p>
      <BotonEnviar enviando="Empezando…">Empezar</BotonEnviar></form>
    <form action={salirDelExamen}><button className="btn texto examen-salir">No soy {t.name}</button></form></Acceso></OtroCodigo>;
  // Mientras rinde, a la pantalla no viaja cuál es la correcta.
  if (estado === "rindiendo") return <OtroCodigo actual={t.code}><Rendir key={t.id} titulo={exam.title} preguntas={preguntas.map(({ texto, opciones }) => ({ texto, opciones }))} inicial={t.answers} restante={t.deadline!.getTime() - new Date().getTime()} /></OtroCodigo>;
  return <OtroCodigo actual={t.code}><section className="seccion"><div className="in rendir">
    {exam.materialId && <Marcar clave={`${exam.materialId} ${exam.id}`} />}
    <h1>{exam.title}</h1>
    <p className="examen-nota"><b>{aciertos(preguntas, t.answers)} de {preguntas.length}</b> <span>{t.name}</span></p>
    <Correccion preguntas={preguntas} respuestas={t.answers} />
    <div className="acciones"><Link className="btn" href="/capacitaciones">Ir a Capacitaciones</Link><form action={salirDelExamen}><BotonEnviar className="btn linea" enviando="Saliendo…">Salir</BotonEnviar></form></div>
  </div></section></OtroCodigo>;
}
