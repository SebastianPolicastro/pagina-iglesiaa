import Link from "next/link";
import { connection } from "next/server";
import { db, hora } from "@/lib/db";
import Fecha from "./Fecha";
import Icono from "./Icono";

const ZONA = "America/Argentina/Buenos_Aires";
const dia = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: ZONA });

// El próximo encuentro del calendario. Si no hay ninguno cargado, o la base no responde, no ocupa lugar en el inicio.
export default async function Proximo() {
  await connection();
  const ahora = new Date();
  const e = await db.event.findFirst({ where: { start: { gte: ahora } }, orderBy: { start: "asc" } })
    .catch(error => { console.error("No se pudo leer el próximo encuentro", error); return null; });
  if (!e) return null;
  const cuando = dia(e.start), manana = dia(new Date(ahora.getTime() + 864e5));
  const semana = e.start.toLocaleDateString("es-AR", { weekday: "long", timeZone: ZONA });
  const mes = e.start.toLocaleDateString("es-AR", { month: "long", timeZone: ZONA });
  return <section className="in proximo-inicio" aria-labelledby="proximo">
    <h2 id="proximo">Próximo encuentro</h2>
    <Link href={`/calendario?mes=${cuando.slice(0, 7)}#evento-${e.id}`} prefetch={false}>
      <Fecha dia={Number(cuando.slice(8))}>{mes}<br />{cuando === dia(ahora) ? "Hoy" : cuando === manana ? "Mañana" : semana[0].toUpperCase() + semana.slice(1)}, <time dateTime={e.start.toISOString()}>{hora(e.start)} hs</time></Fecha>
      <h3>{e.title}</h3><Icono nombre="siguiente" /></Link>
  </section>;
}
