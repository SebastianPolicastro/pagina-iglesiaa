import Link from "next/link";
import { db } from "@/lib/db";
import { dia, hora, parte } from "@/lib/fechas";
import Encabezado from "@/app/ui/Encabezado";
import Fecha from "@/app/ui/Fecha";
import Icono from "@/app/ui/Icono";
import { Vacio } from "@/app/ui/Mensajes";

export const dynamic = "force-dynamic";
export const metadata = { title: "Calendario", description: "Encuentros y actividades de cada mes en la iglesia Una Puerta a la Esperanza, en Boedo." };

const SEMANA = [["Lu", "Lunes"], ["Ma", "Martes"], ["Mi", "Miércoles"], ["Ju", "Jueves"], ["Vi", "Viernes"], ["Sá", "Sábado"], ["Do", "Domingo"]];

export default async function Calendario({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const q = (await searchParams).mes, hoy = dia(new Date());
  const mes = typeof q === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(q) ? q : hoy.slice(0, 7);
  const [a, m] = mes.split("-").map(Number);
  const mover = (n: number) => new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
  const desde = new Date(`${mes}-01T00:00:00-03:00`), hasta = new Date(`${mover(1)}-01T00:00:00-03:00`);
  const eventos = await db.event.findMany({ where: { start: { gte: desde, lt: hasta } }, orderBy: { start: "asc" } });

  const porDia = new Map<number, typeof eventos>();
  for (const e of eventos) { const d = Number(dia(e.start).slice(8)); porDia.set(d, [...(porDia.get(d) ?? []), e]); }
  const vacios = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(a, m, 0)).getUTCDate();
  const semanas = Array.from({ length: Math.ceil((vacios + total) / 7) }, (_, s) =>
    Array.from({ length: 7 }, (_, i) => { const n = s * 7 + i - vacios + 1; return n >= 1 && n <= total ? n : 0; }));
  const nombreMes = new Date(Date.UTC(a, m - 1, 15)).toLocaleDateString("es-AR", { month: "long", year: "numeric", timeZone: "UTC" });
  const esHoy = (n: number) => `${mes}-${String(n).padStart(2, "0")}` === hoy;

  const ahora = new Date(), porVenir = eventos.filter(e => e.start >= ahora), pasados = eventos.filter(e => e.start < ahora);
  const lista = (es: typeof eventos) => <ol className="eventos">{es.map(e => <li key={e.id} id={`evento-${e.id}`} className={e.start < ahora ? "paso" : undefined}>
    <Fecha dia={Number(dia(e.start).slice(8))}>{parte(e.start, { weekday: "long" })}<br /><time dateTime={e.start.toISOString()}>{hora(e.start)} hs</time></Fecha>
    <div>{e === porVenir[0] && mes === hoy.slice(0, 7) && <p className="proximo">Próximo encuentro</p>}<h3>{e.title}</h3>{e.note && <p>{e.note}</p>}</div></li>)}</ol>;

  return <><Encabezado className="con-mes" titulo="Calendario" bajada="Los encuentros de cada mes." pie={<div className="mes-barra"><h2 id="mes">{nombreMes}</h2>
        <nav aria-label="Cambiar de mes"><Link className="btn linea" href={`?mes=${mover(-1)}`} scroll={false} rel="nofollow"><Icono nombre="anterior" /><span>Mes </span><b>anterior</b></Link>
          <Link className="btn linea" href={`?mes=${mover(1)}`} scroll={false} rel="nofollow"><span>Mes </span><b>siguiente</b><Icono nombre="siguiente" /></Link></nav></div>}>
      <table className="mes" aria-labelledby="mes">
        <thead><tr>{SEMANA.map(([corto, largo]) => <th scope="col" key={corto}><abbr title={largo}>{corto}</abbr></th>)}</tr></thead>
        <tbody>{semanas.map((semana, s) => <tr key={s}>{semana.map((n, i) => { const del = porDia.get(n); return n
          ? <td key={i} className={esHoy(n) ? "hoy" : undefined} aria-current={esHoy(n) ? "date" : undefined}>
            {del ? <a href={`#evento-${del[0].id}`} aria-label={`${n}: ${del.map(e => e.title).join(", ")}`}>{n}<i aria-hidden="true">{del.slice(0, 3).map(e => <i key={e.id} />)}</i></a> : n}</td>
          : <td key={i} />; })}</tr>)}</tbody></table></Encabezado>
    <section className="in seccion" aria-label="Encuentros del mes">
      {/* Primero lo que viene: es lo que se busca. Lo que ya pasó queda debajo. */}
      {porVenir.length > 0 && lista(porVenir)}
      {pasados.length > 0 && <>{porVenir.length > 0 && <h2 className="ya-pasaron">Ya pasaron</h2>}{lista(pasados)}</>}
      {!eventos.length && <Vacio titulo="No hay eventos este mes."><p>Las reuniones de todas las semanas están en <Link href="/horarios">Horarios</Link>.</p></Vacio>}
    </section></>;
}
