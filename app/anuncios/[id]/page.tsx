import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { vistaPrevia } from "@/lib/enlaces";
import { anuncio } from "@/lib/publico";
import Encabezado from "@/app/ui/Encabezado";
import Anuncio from "../Anuncio";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
const leer = cache(anuncio);

// Lo que se ve en WhatsApp al compartir: el título y el principio del texto.
export async function generateMetadata({ params }: Props) {
  const p = await leer((await params).id);
  if (!p) return { title: "Anuncio" };
  const texto = p.body.replace(/\s+/g, " "), description = texto.length > 160 ? `${texto.slice(0, 160).replace(/\s\S*$/, "")}…` : texto;
  return { title: p.title, description, robots: { index: false }, openGraph: vistaPrevia(p.title, description) };
}

// Un solo anuncio: es la página que se abre desde un link compartido.
export default async function UnAnuncio({ params }: Props) {
  const p = await leer((await params).id);
  if (!p) notFound();
  return <div className="compartido"><Encabezado className="con-anuncio" titulo="Anuncio"><Anuncio p={p} /><Link className="btn linea arena" href="/anuncios">Ver todos los anuncios</Link></Encabezado></div>;
}
