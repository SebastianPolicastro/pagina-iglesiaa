import { sitio } from "./sitio";

export const mapa = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sitio.direccion)}`;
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
