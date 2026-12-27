// Pasa un encuentro del sitio al calendario de cada persona: enlace de Google Calendar y archivo .ics (iPhone, Outlook y otros).
// El final se agenda solo si está cargado en Gestión: no se inventa una duración.
const NOMBRE = "Una Puerta a la Esperanza";
// 20261226T210000Z: en hora universal, así cada teléfono la pasa a su hora sin confundirse.
const momento = (d) => d.toISOString().slice(0, 19).replace(/[-:]/g, "") + "Z";
const detalle = (e, url) => [e.note, NOMBRE, url].filter(Boolean).join("\n\n");

export const enlaceGoogle = (e, url) => `https://calendar.google.com/calendar/render?${new URLSearchParams({
  action: "TEMPLATE", text: e.title, dates: `${momento(e.start)}/${momento(e.end ?? e.start)}`, details: detalle(e, url), ...(e.place ? { location: e.place } : {}),
})}`;

// Con "Sitio de escritorio", Android se presenta solo como Linux. El iPhone y el iPad nunca dicen ninguno de los dos.
export const esAndroid = (navegador) => /Android|Linux/i.test(navegador ?? "");

const texto = (s) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n?|\n/g, "\\n");
// El formato pide renglones de hasta 75 bytes; lo que sigue va abajo, con un espacio adelante. No se corta ninguna letra.
const renglon = (s) => {
  const partes = [""];
  let bytes = 0;
  for (const letra of s) {
    const n = Buffer.byteLength(letra);
    if (bytes + n > 75) { partes.push(" "); bytes = 1; }
    partes[partes.length - 1] += letra;
    bytes += n;
  }
  return partes.join("\r\n");
};

export const archivoIcs = (e, url, ahora = new Date()) => [
  "BEGIN:VCALENDAR", "VERSION:2.0", `PRODID:-//${NOMBRE}//Calendario//ES`, "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
  "BEGIN:VEVENT", `UID:${e.id}@esperanzaboedo.com`, `DTSTAMP:${momento(ahora)}`, `DTSTART:${momento(e.start)}`,
  ...(e.end ? [`DTEND:${momento(e.end)}`] : []), ...(e.place ? [`LOCATION:${texto(e.place)}`] : []),
  `SUMMARY:${texto(e.title)}`, `DESCRIPTION:${texto(detalle(e, url))}`, `URL:${url}`,
  "END:VEVENT", "END:VCALENDAR", "",
].map(renglon).join("\r\n");
