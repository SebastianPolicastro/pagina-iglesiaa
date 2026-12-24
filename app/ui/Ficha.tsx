import { origen } from "@/lib/enlaces";

// Datos que leen los buscadores y no se ven en la página. El reemplazo impide cerrar la etiqueta desde un texto cargado en Gestión.
export default function Ficha({ datos }: { datos: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...datos }).replace(/</g, "\\u003c") }} />;
}

// El camino hasta la página, para que Google lo muestre en lugar de la dirección: Capacitaciones › Miembros
export function Camino({ pasos }: { pasos: [nombre: string, ruta: string][] }) {
  return <Ficha datos={{ "@type": "BreadcrumbList", itemListElement: pasos.map(([name, ruta], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${origen}${ruta}` })) }} />;
}
