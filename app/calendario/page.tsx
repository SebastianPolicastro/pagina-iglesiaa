import { Fragment } from "react";
import Link from "next/link";
import { db } from "@/lib/db";
import { dia, hora, parte } from "@/lib/fechas";
import { reuniones } from "@/lib/horarios";
import Fecha from "@/app/ui/Fecha";
import Icono from "@/app/ui/Icono";
import { Vacio } from "@/app/ui/Mensajes";
import Agendar from "./Agendar";
import CerrarAgendar from "./CerrarAgendar";
import IrAlEncuentro from "./IrAlEncuentro";

export const dynamic = "force-dynamic";
export const metadata = { title: "Calendario de encuentros y actividades", description: "Próximos encuentros y actividades de la iglesia Una Puerta a la Esperanza, en Boedo, Buenos Aires: fechas y horarios de cada mes." };

const SEMANA = [["Lu", "Lunes"], ["Ma", "Martes"], ["Mi", "Miércoles"], ["Ju", "Jueves"], ["Vi", "Viernes"], ["Sá", "Sábado"], ["Do", "Domingo"]];

export default async function Calendario({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const q = (await searchParams).mes, ahora = new Date(), hoy = dia(ahora), esteMes = hoy.slice(0, 7);
  const mes = typeof q === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(q) ? q : esteMes;
  const [a, m] = mes.split("-").map(Number);
  const mover = (n: number) => new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
  const desde = new Date(`${mes}-01T00:00:00-03:00`), hasta = new Date(`${mover(1)}-01T00:00:00-03:00`);
  const eventos = await db.event.findMany({ where: { start: { gte: desde, lt: hasta } }, orderBy: { start: "asc" } });

  // Un día se muestra una sola vez, con todos sus encuentros. Pasa a "Ya pasaron" recién cuando termina.
  const porDia = new Map<number, typeof eventos>();
  for (const e of eventos) { const d = Number(dia(e.start).slice(8)); porDia.set(d, [...(porDia.get(d) ?? []), e]); }
  const clave = (n: number) => `${mes}-${String(n).padStart(2, "0")}`;
  const dias = [...porDia], vienen = dias.filter(([n]) => clave(n) >= hoy), pasaron = dias.filter(([n]) => clave(n) < hoy);
  const falta = (n: number) => { const f = Math.round((Date.parse(clave(n)) - Date.parse(hoy)) / 864e5); return f === 0 ? "Hoy" : f === 1 ? "Mañana" : f <= 31 ? `En ${f} días` : ""; };

  const vacios = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(a, m, 0)).getUTCDate();
  const semanas = Array.from({ length: Math.ceil((vacios + total) / 7) }, (_, s) =>
    Array.from({ length: 7 }, (_, i) => { const n = s * 7 + i - vacios + 1; return n >= 1 && n <= total ? n : 0; }));
  const nombreMes = `${new Date(Date.UTC(a, m - 1, 15)).toLocaleDateString("es-AR", { month: "long", timeZone: "UTC" })} ${a}`;

  const lista = (ds: typeof dias, className: string) => <ol className={`dias ${className}`}>{ds.map(([n, es]) => <li key={n} id={`dia-${n}`}>
    <Fecha dia={n}>{parte(es[0].start, { weekday: "long" })}{className === "vienen" && falta(n) && <><br />{falta(n)}</>}</Fecha>
    <div>{es.map(e => <div className="encuentro" key={e.id} id={`evento-${e.id}`}>
      <h3>{e.title}</h3><div className="cuando-fila"><p className="cuando"><time dateTime={e.start.toISOString()}>{hora(e.start)} hs</time></p>{e.start > ahora && <Agendar encuentro={e} />}</div>
      {e.note && <p>{e.note}</p>}</div>)}</div></li>)}</ol>;
  const semanales = <>{reuniones.map(({ dia, hora }, i) => <Fragment key={dia}>{i > 0 && " "}<span className="junto">{i > 0 && "y "}{dia.toLowerCase()} {hora} hs</span></Fragment>)}</>;

  return <div className="calendario"><IrAlEncuentro /><CerrarAgendar /><div className="in">
    <div className="calendario-titulo"><h1>Calendario</h1><p className="bajada">Los encuentros de cada mes.</p></div>
    <div className="mes-caja">
      <div className="mes-barra">
        <Link className="btn linea" href={`?mes=${mover(-1)}`} scroll={false} rel="nofollow" aria-label="Mes anterior"><Icono nombre="anterior" /></Link>
        <h2 id="mes" aria-live="polite">{nombreMes}</h2>
        <Link className="btn linea" href={`?mes=${mover(1)}`} scroll={false} rel="nofollow" aria-label="Mes siguiente"><Icono nombre="siguiente" /></Link>
      </div>
      <table className="mes" aria-labelledby="mes">
        <thead><tr>{SEMANA.map(([corto, largo]) => <th scope="col" key={corto}><abbr title={largo}>{corto}</abbr></th>)}</tr></thead>
        <tbody>{semanas.map((semana, s) => <tr key={s}>{semana.map((n, i) => { if (!n) return <td key={i} />; const del = porDia.get(n), esHoy = clave(n) === hoy; return <td key={i} className={esHoy ? "hoy" : clave(n) < hoy ? "antes" : undefined} aria-current={esHoy ? "date" : undefined}>
          {del ? <a href={`#dia-${n}`} aria-label={`${n}: ${del.map(e => e.title).join(", ")}`}>{n}{del.length > 1 && <i aria-hidden="true">{del.slice(0, 3).map(e => <i key={e.id} />)}</i>}</a> : n}</td>; })}</tr>)}</tbody></table>
      {mes !== esteMes && <p className="mes-volver"><Link href="/calendario" scroll={false}>Volver a este mes</Link></p>}
    </div>
    <section className="agenda" aria-label="Encuentros del mes">
      {vienen.length > 0 && <>{mes === esteMes && <h2>Lo que viene</h2>}{lista(vienen, "vienen")}</>}
      {!eventos.length && <Vacio titulo="No hay encuentros este mes."><p>Todas las semanas nos reunimos: {semanales}. <Link href="/horarios">Ver horarios</Link></p></Vacio>}
      {eventos.length > 0 && <p className="semanales">Además, todas las semanas: {semanales}. <Link className="junto" href="/horarios">Ver horarios</Link></p>}
      {pasaron.length > 0 && <><h2>Ya pasaron</h2>{lista(pasaron, "pasaron")}</>}
    </section>
  </div></div>;
}
