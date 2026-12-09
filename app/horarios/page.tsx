const agenda = [
<<<<<<< HEAD
  ["Miércoles", "Todas las semanas", "20:30hs Reunión"],
  ["Viernes", "2 veces al mes", "19:30hs Adolescentes", "21:00hs Jóvenes"],
  ["Sábados", "Todas las semanas", "18:00hs Oración", "18:30hs Merienda", "19:30hs Reunion general"],
=======
  ["Miércoles", "Todas las semanas", "21:00 Reunión"],
  ["Sábados", "Todas las semanas", "18:00 Oración", "18:30 Merienda", "19:00 Culto"],
  ["Viernes", "2 veces al mes", "20:00 Adolescentes", "21:00 Jóvenes"],
>>>>>>> 913fef621438d8b25d71644c29542595d1c2d65b
];
export default function Horarios() {
  return <>
    <section className="oscuro portada"><div className="in"><h1>Horarios y cultos</h1><p className="bajada">Hay un lugar para vos. Te esperamos.</p></div></section>
    <section className="piedra"><div className="in"><div className="hoja">
      {agenda.map(([dia, cada, ...horas]) => <div className="renglon" key={dia}>
        <div><h2>{dia}</h2><small>{cada}</small></div>
        <ul>{horas.map(h => <li key={h}><time>{h.slice(0, 5)}</time>{h.slice(6)}</li>)}</ul></div>)}
      <p className="nota"><strong>Cada mes:</strong> Santa Cena el primer sábado y ayuno congregacional el primer domingo.<br />
        La fecha de los viernes puede variar: <a href="/calendario">mirá el calendario</a>.</p>
    </div></div></section>
  </>;
}
