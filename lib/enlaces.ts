import { dia } from "./fechas";
import { sitio } from "./sitio";

// Dónde queda, como se lee en las páginas y en los resultados de Google
export const lugar = "Cochabamba 3116, Boedo";
export const lugarCompleto = `${lugar}, Buenos Aires`;
export const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lugarCompleto)}`;
// El encuentro dentro de la página de calendario, en su mes
export const enlaceEncuentro = (e: { id: string; start: Date }) => `/calendario?mes=${dia(e.start).slice(0, 7)}#evento-${e.id}`;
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

// Conversación de WhatsApp con un mensaje ya escrito
export const whatsapp = (mensaje: string) => `https://wa.me/${sitio.whatsapp}?text=${encodeURIComponent(mensaje)}`;
// Por dónde escribirnos: WhatsApp si hay un número cargado; si no, un mensaje directo de Instagram
export const escribir = sitio.whatsapp ? whatsapp("Hola, quiero visitar la iglesia.") : `https://ig.me/m/${sitio.instagram}`;
