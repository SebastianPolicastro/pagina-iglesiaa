import type { MetadataRoute } from "next";
import { AREAS } from "@/lib/areas";
import { origen, secciones } from "@/lib/enlaces";

// Páginas públicas para los buscadores. La de líderes no va: pide clave.
export default function sitemap(): MetadataRoute.Sitemap {
  const areas = AREAS.filter(a => a.id !== "LIDERES").map(a => `/capacitaciones/${a.slug}`);
  return [...new Set(["/", ...secciones.map(s => s.href), ...areas, "/privacidad"])].map(ruta => ({ url: new URL(ruta, origen).href }));
}
