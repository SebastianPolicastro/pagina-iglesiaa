import Link from "next/link";
import { connection } from "next/server";
import { db } from "@/lib/db";
import { enlaceEncuentro } from "@/lib/enlaces";
import { dia, hora, parte } from "@/lib/fechas";
import Icono from "./Icono";

// El próximo encuentro del calendario. Si no hay ninguno cargado, o la base no responde, deja en su lugar el enlace a los horarios.
export default async function Proximo() {
  await connection();
  const ahora = new Date();
  const e = await db.event.findFirst({ where: { start: { gte: ahora } }, orderBy: { start: "asc" } })
    .catch(error => { console.error("No se pudo leer el próximo encuentro", error); return null; });
  if (!e) return <Link className="ver-mas" href="/horarios">Ver todos los horarios<Icono nombre="siguiente" /></Link>;
  const cuando = dia(e.start), manana = dia(new Date(ahora.getTime() + 864e5));
  const semana = parte(e.start, { weekday: "long" });
  const nombre = cuando === dia(ahora) ? "Hoy" : cuando === manana ? "Mañana" : semana[0].toUpperCase() + semana.slice(1);
  return <Link className="proximo-inicio" href={enlaceEncuentro(e)} prefetch={false}>
    <span>Próximo encuentro</span>
    <h3>{e.title}</h3>
    <time dateTime={e.start.toISOString()}>{nombre} {Number(cuando.slice(8))} de {parte(e.start, { month: "long" })}, {hora(e.start)}&nbsp;hs<Icono nombre="siguiente" /></time>
  </Link>;
}
