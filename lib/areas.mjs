/** @type {readonly { slug: string; id: string; nombre: string; texto: string }[]} */
export const AREAS = Object.freeze([
  { slug: "miembros", id: "MIEMBROS", nombre: "Miembros", texto: "Material para crecer en la fe" },
  { slug: "lideres", id: "LIDERES", nombre: "Líderes", texto: "Acceso con clave" },
  { slug: "encuentristas", id: "ENCUENTRISTAS", nombre: "Encuentristas", texto: "Material para tu encuentro" },
  { slug: "bautizantes", id: "BAUTIZANTES", nombre: "Bautizantes", texto: "Preparación para el bautismo" },
]);

/** @param {string} id */
export const nombreArea = (id) => AREAS.find((a) => a.id === id)?.nombre ?? id;
