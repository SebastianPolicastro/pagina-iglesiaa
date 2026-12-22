import Link from "next/link";
import { AREAS } from "@/lib/areas";
import Encabezado from "@/app/ui/Encabezado";
import Vano from "@/app/ui/Vano";

export const metadata = { title: "Capacitaciones", description: "Material y exámenes para miembros, encuentristas, bautizantes y líderes de la iglesia." };

// Cuatro puertas iguales sobre un piso de luz. La de líderes pide clave: es la única cerrada.
export default function Capacitaciones() {
  return <><Encabezado titulo="Capacitaciones" bajada="Crecer en la fe, paso a paso." />
    <div className="grupos"><ul className="in">{AREAS.map(a => <li key={a.slug}>
      <Link href={`/capacitaciones/${a.slug}`} prefetch={false} className={a.id === "LIDERES" ? "con-clave" : undefined}>
        <Vano cerrado={a.id === "LIDERES"} /><div><h2>{a.nombre}</h2><p>{a.texto}</p></div></Link></li>)}</ul></div></>;
}
