export const AREAS = [
  { slug: "miembros", id: "MIEMBROS", nombre: "Miembros", texto: "Material para crecer en la fe" },
  { slug: "lideres", id: "LIDERES", nombre: "Líderes", texto: "Acceso con clave" },
  { slug: "encuentristas", id: "ENCUENTRISTAS", nombre: "Encuentristas", texto: "Material para tu encuentro" },
  { slug: "bautizantes", id: "BAUTIZANTES", nombre: "Bautizantes", texto: "Preparación para el bautismo" },
] as const;
export const nombreArea = (id: string) => AREAS.find(a => a.id === id)?.nombre ?? id;
