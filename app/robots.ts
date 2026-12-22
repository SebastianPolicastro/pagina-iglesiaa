import type { MetadataRoute } from "next";
import { origen } from "@/lib/enlaces";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/pdf/"] }, sitemap: `${origen}/sitemap.xml` };
}
