const agenda: [string, string, string[][]][] = [
  ["Miércoles", "Todas las semanas", [["20:30", "Reunión"]]],
  ["Viernes", "2 veces al mes", [["19:30", "Adolescentes"], ["21:00", "Jóvenes"]]],
  ["Sábados", "Todas las semanas", [["18:00", "Oración"], ["18:30", "Merienda"], ["19:30", "Reunión general"]]],
];
export default function Horarios() {
  return <>
    <section className="oscuro portada"><div className="in"><h1>Horarios y cultos</h1><p className="bajada">Hay un lugar para vos. Te esperamos.</p></div></section>
    <section className="piedra"><div className="in"><div className="hoja">
      {agenda.map(([dia, cada, horas]) => <div className="renglon" key={dia}>
        <div><h2>{dia}</h2><small>{cada}</small></div>
        <ul>{horas.map(([h, t]) => <li key={h}><time>{h} hs</time><span>{t}</span></li>)}</ul></div>)}
      <p className="nota"><strong>Cada mes:</strong> Santa Cena el primer sábado y ayuno congregacional el primer domingo.<br />
        La fecha de los viernes puede variar: <a href="/calendario">mirá el calendario</a>.</p>
    </div></div></section>
  </>;
}
