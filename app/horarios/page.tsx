import Link from "next/link";
import { agenda, mensuales } from "@/lib/horarios";
import Encabezado from "@/app/ui/Encabezado";

export const metadata = { title: "Horarios y cultos", description: "Días y horarios de las reuniones, jóvenes, adolescentes y oración en Cochabamba 3116, Boedo." };

const general = (que: string) => que.startsWith("Reunión");

// Primero, las dos reuniones generales en grande. Debajo, lo que pasa el resto de la semana y del mes.
export default function Horarios() {
  return <div className="horarios"><Encabezado titulo="Horarios y cultos" bajada="Hay un lugar para vos. Te esperamos." />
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
