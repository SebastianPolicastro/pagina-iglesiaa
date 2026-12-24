import Link from "next/link";
import { agenda, mensuales, reuniones } from "@/lib/horarios";
import { lugar } from "@/lib/enlaces";
import Encabezado from "@/app/ui/Encabezado";

export const metadata = { title: "Horarios de reuniones y cultos en Boedo", description: `Horarios de la iglesia Una Puerta a la Esperanza: reuniones los ${reuniones.map(({ dia, hora }) => `${dia.toLowerCase()} ${hora}`).join(" y ")} hs, oración, jóvenes y adolescentes. Te esperamos en ${lugar}.` };

const general = (que: string) => que.startsWith("Reunión");

// Primero, las dos reuniones generales en grande. Debajo, lo que pasa el resto de la semana y del mes.
export default function Horarios() {
  return <div className="horarios"><Encabezado titulo="Horarios y cultos" bajada={`Hay un lugar para vos. Te esperamos en ${lugar}.`} />
    <div className="generales">{agenda.flatMap(({ dia, cada, horas }) => horas.filter(([, que]) => general(que)).map(([hora, que]) => <section key={dia}>
      <h2>{dia}</h2><p className="hora"><time>{hora}</time><small>hs</small></p><p><b>{que}</b><br />{cada}</p></section>))}</div>
    <div className="in resto">
      {agenda.map(({ dia, cada, varia, horas }) => ({ dia, cada, varia, otras: horas.filter(([, que]) => !general(que)), previas: horas.some(([, que]) => general(que)) })).filter(d => d.otras.length).map(({ dia, cada, varia, otras, previas }) => <section key={dia}>
        <h2>{previas ? `${dia}, antes de la reunión` : `${dia}, ${cada}`}</h2>
        <ul>{otras.map(([hora, que]) => <li key={hora}><time>{hora}<small> hs</small></time><span>{que}</span></li>)}</ul>
        {varia && <p>La fecha puede variar: <Link className="junto" href="/calendario">mirá el calendario</Link>.</p>}</section>)}
      <section><h2>Una vez al mes</h2><dl>{mensuales.map(([cuando, que]) => <div key={que}><dt>{cuando}</dt><dd>{que}</dd></div>)}</dl></section>
    </div></div>;
}
