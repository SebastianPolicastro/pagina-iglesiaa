import { dia, hora, parte, ultimoDia } from "./fechas";
import { sitio } from "./sitio";

// Dónde queda, como se lee en las páginas y en los resultados de Google
export const lugar = "Cochabamba 3116, Boedo";
export const lugarCompleto = `${lugar}, Buenos Aires`;
export const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lugarCompleto)}`;
// El encuentro dentro de la página de calendario, en su mes
export const enlaceEncuentro = (e: { id: string; start: Date }) => `/calendario?mes=${dia(e.start).slice(0, 7)}#evento-${e.id}`;
// El día y la hora en un renglón: "Domingo 10 de enero, 09:30 hs"
export function cuando(e: { start: Date; end: Date | null }) {
  const de = (d: Date) => `${parte(d, { weekday: "long" })} ${parte(d, { day: "numeric" })} de ${parte(d, { month: "long" })}`, largo = ultimoDia(e) !== dia(e.start);
  const texto = `${de(e.start)}, ${hora(e.start)}${e.end ? ` a ${largo ? `${de(e.end)}, ` : ""}${hora(e.end)}` : ""} hs`;
  return texto[0].toUpperCase() + texto.slice(1);
}
export const instagram = (cuenta: string) => `https://instagram.com/${cuenta}`;

export const secciones = [
  { href: "/", nombre: "Inicio" },
  { href: "/horarios", nombre: "Horarios" },
  { href: "/capacitaciones", nombre: "Capacitaciones" },
  { href: "/jovenes", nombre: "Jóvenes" },
  { href: "/anuncios", nombre: "Anuncios" },
  { href: "/calendario", nombre: "Calendario" },
] as const;
// Dirección principal del sitio: la usan Google y la vista previa al compartir.
export const origen = "https://www.esperanzaboedo.com";
// Cómo se ve en WhatsApp el link de un encuentro o de un anuncio. La imagen es la de todo el sitio: hay que nombrarla, porque al cambiar el título Next deja de ponerla.
export const vistaPrevia = (title: string, description: string) => ({ title, description, type: "website" as const, locale: "es_AR", siteName: "Una Puerta a la Esperanza", url: "./", images: [{ url: "/opengraph-image.jpg", width: 1200, height: 630 }] });

// Conversación de WhatsApp con un mensaje ya escrito
export const whatsapp = (mensaje: string) => `https://wa.me/${sitio.whatsapp}?text=${encodeURIComponent(mensaje)}`;
// Por dónde escribirnos: WhatsApp si hay un número cargado; si no, un mensaje directo de Instagram
export const escribir = sitio.whatsapp ? whatsapp("Hola, quiero visitar la iglesia.") : `https://ig.me/m/${sitio.instagram}`;
