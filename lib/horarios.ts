// Horarios de reunión. Se muestran en /horarios; el inicio muestra solo las dos reuniones generales.
export const agenda = [
  { dia: "Miércoles", cada: "Todas las semanas", varia: false, horas: [["20:30", "Reunión"]] },
  { dia: "Viernes", cada: "2 veces al mes", varia: true, horas: [["19:30", "Adolescentes"], ["21:00", "Jóvenes"]] },
  { dia: "Sábados", cada: "Todas las semanas", varia: false, horas: [["18:00", "Oración"], ["18:30", "Merienda"], ["19:30", "Reunión general"]] },
];
export const mensuales = [["Primer sábado del mes", "Santa Cena"], ["Primer domingo del mes", "Ayuno congregacional"]];

// Las dos reuniones generales, para el inicio y los buscadores
export const reuniones = agenda.flatMap(({ dia, horas }) => horas.filter(([, que]) => que.startsWith("Reunión")).map(([hora]) => ({ dia, hora })));
