// Un solo juego de íconos: trazo de 1.75 sobre una grilla de 24.
const trazos = {
  menu: "M4 7h16M4 12h16M4 17h16",
  cerrar: "M6 6l12 12M18 6L6 18",
  anterior: "M15 5l-7 7 7 7",
  siguiente: "M9 5l7 7-7 7",
  candado: "M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11",
  lugar: "M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  instagram: "M7.5 4h9A3.5 3.5 0 0 1 20 7.5v9a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 16.5v-9A3.5 3.5 0 0 1 7.5 4zM12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM16.7 7.3h.01",
  mensaje: "M4.5 5h15v11.5h-8L7 20v-3.5H4.5zM8.5 9h7M8.5 12.5h4.5",
  calendario: "M4.5 6h15v14h-15zM4.5 10.5h15M8.5 3.5V8M15.5 3.5V8",
  archivo: "M6.5 3.5h7.5l4 4v13H6.5zM13.5 3.5V8H18M9.5 12.5h5M9.5 16h5",
  descargar: "M12 4v11.5M7 11l5 5 5-5M5 20h14",
  compartir: "M12 15.5V4M7.5 8L12 3.5 16.5 8M7 11.5H5v9h14v-9h-2",
  examen: "M4.5 19.5l1-4.5L16 4.5l3.5 3.5L9 18.5zM13.5 7l3.5 3.5",
  borrar: "M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.3 11v5M13.7 11v5",
  buscar: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20",
  mas: "M12 5v14M5 12h14",
  listo: "M5 12.5l4.5 4.5L19 7.5",
  alerta: "M12 4l9 16H3zM12 10v4.5M12 17.2h.01",
  salir: "M10 4.5H5v15h5M9.5 12H20M16 8l4 4-4 4",
  ver: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  ocultar: "M4 4l16 16M9.9 5.8A9 9 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.7M6.3 7.7A17 17 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4-.9M9.9 9.9a3 3 0 0 0 4.2 4.2",
  pedidos: "M6.5 3.5h11v17l-2.75-2-2.75 2-2.75-2-2.75 2zM9.5 8h5M9.5 12h5",
  cocina: "M5 10h14v7a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 5 17zM2.5 12.5H5M19 12.5h2.5M9 7V4.5M12 7V4.5M15 7V4.5",
  cuentas: "M3.5 6.5h17v11h-17zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6.5 9.5h.01M17.5 14.5h.01",
  comidas: "M7 3.5v17M4.5 3.5V8a2.5 2.5 0 0 0 5 0V3.5M17 20.5v-17c-2.5 1-3.5 4-3.5 7.5v2H17",
} as const;

export type NombreIcono = keyof typeof trazos;

export default function Icono({ nombre }: { nombre: NombreIcono }) {
  return <svg className="icono" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={trazos[nombre]} /></svg>;
}
