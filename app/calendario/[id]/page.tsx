import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cuando, enlaceEncuentro, lugar, vistaPrevia } from "@/lib/enlaces";
import { parte } from "@/lib/fechas";
import { encuentro } from "@/lib/publico";
import Compartir from "@/app/ui/Compartir";
import Encabezado from "@/app/ui/Encabezado";
import Icono from "@/app/ui/Icono";
import Agendar from "../Agendar";
import CerrarAgendar from "../CerrarAgendar";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }> };
const leer = cache(encuentro);

// Lo que se ve en WhatsApp al compartir: el título y, debajo, el día, la hora y el lugar.
export async function generateMetadata({ params }: Props) {
  const e = await leer((await params).id);
  if (!e) return { title: "Encuentro" };
  const description = [`${cuando(e)}.`, `${e.place ?? lugar}.`, e.note].filter(Boolean).join(" ").slice(0, 200);
  return { title: e.title, description, robots: { index: false }, openGraph: vistaPrevia(e.title, description) };
}

// Un solo encuentro: es la página que se abre desde un link compartido.
export default async function Encuentro({ params }: Props) {
  const e = await leer((await params).id);
  if (!e) notFound();
  const viene = e.start > new Date(), donde = e.place ?? (viene ? lugar : null);
  return <div className="compartido"><CerrarAgendar /><Encabezado titulo={e.title}>
    <div className="dias encuentro"><div className="cuando-fila"><p className="cuando largo">{cuando(e)}</p>{viene && <span className="cuando-acciones"><Agendar encuentro={e} /><Compartir ruta={`/calendario/${e.id}`} texto={`${e.title}: ${cuando(e)}`} que={e.title} /></span>}</div>
      {donde && <p className="donde"><Icono nombre="lugar" /><span><span className="oculto">Lugar: </span>{donde}</span></p>}
      {e.note && <p className="nota">{e.note}</p>}
      {!viene && <p className="nota">Este encuentro ya pasó.</p>}</div>
    <Link className="btn linea arena" href={viene ? enlaceEncuentro(e) : "/calendario"}><Icono nombre="calendario" />Ver {viene ? `todo ${parte(e.start, { month: "long" })}` : "lo que viene"}</Link></Encabezado></div>;
}
