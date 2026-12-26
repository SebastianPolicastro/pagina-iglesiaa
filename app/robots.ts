import type { MetadataRoute } from "next";
import { origen } from "@/lib/enlaces";

// Gestión no se bloquea acá: así Google puede entrar, leer que pide no figurar ("noindex") y sacarla de los resultados.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/pdf/"] }, sitemap: `${origen}/sitemap.xml` };
}
