import { sitio } from "@/lib/sitio";
import { agenda, mensuales, reuniones } from "@/lib/horarios";
import { instagram, lugar } from "@/lib/enlaces";
import Cita from "@/app/ui/Cita";
import Encabezado from "@/app/ui/Encabezado";
import NuevaPestana from "@/app/ui/NuevaPestana";
import Vitral from "@/app/ui/Vitral";

export const metadata = { title: "Horarios y reuniones en Boedo", description: `Horarios de la iglesia Una Puerta a la Esperanza: reuniones los ${reuniones.map(({ dia, hora }) => `${dia.toLowerCase()} ${hora}`).join(" y ")} hs, oración, jóvenes y adolescentes. Te esperamos en ${lugar}.` };

const general = (que: string) => que.startsWith("Reunión");

// Primero, las dos reuniones generales en grande. Debajo, lo que pasa el resto de la semana y del mes.
export default function Horarios() {
  return <div className="horarios"><Encabezado className="con-arco" titulo="Horarios y reuniones" bajada={`Hay un lugar para vos. Te esperamos en ${lugar}.`}>
      <Vitral motivo="cena" /></Encabezado>
    <div className="generales">{agenda.flatMap(({ dia, cada, horas }) => horas.filter(([, que]) => general(que)).map(([hora, que]) => <section key={dia}>
      <h2>{dia}</h2><p className="hora"><time>{hora}</time><small>hs</small></p><p><b>{que}</b><br />{cada}</p></section>))}</div>
    <div className="in resto">
      {agenda.map(({ dia, cada, varia, horas }) => ({ dia, cada, varia, otras: horas.filter(([, que]) => !general(que)), previas: horas.some(([, que]) => general(que)) })).filter(d => d.otras.length).map(({ dia, cada, varia, otras, previas }) => <section key={dia}>
        <header><h2>{dia}</h2><p>{previas ? "Antes de la reunión" : cada}</p></header>
        <ul>{otras.map(([hora, que]) => <li key={hora}><time>{hora}</time><small>hs</small><span>{que}</span></li>)}</ul>
        {varia && <p>La fecha puede variar: <a className="junto" href={instagram(sitio.instagramJovenes)} target="_blank" rel="noreferrer">confirmala en Instagram<NuevaPestana /></a>.</p>}</section>)}
      <section><header><h2>Mensuales</h2><p>Una vez al mes</p></header><dl>{mensuales.map(([cuando, que]) => <div key={que}><dt>{cuando}</dt><dd>{que}</dd></div>)}</dl></section>
    </div>
    <Cita cierre de="Jesús, en Mateo 11:28">Venid a mí todos los que estáis trabajados y cargados, que yo os haré&nbsp;descansar.</Cita></div>;
}
