import Link from "next/link";
import { dia, hora, parte } from "@/lib/fechas";
import { enlaceEncuentro, lugar, lugarCompleto, origen } from "@/lib/enlaces";
import { encuentrosEntre, proximos } from "@/lib/publico";
import Ficha from "@/app/ui/Ficha";
import Cita from "@/app/ui/Cita";
import Fecha from "@/app/ui/Fecha";
import Icono from "@/app/ui/Icono";
import { Vacio } from "@/app/ui/Mensajes";
import Vitral from "@/app/ui/Vitral";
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
  const eventos = await encuentrosEntre(desde, hasta);

  const clave = (n: number) => `${mes}-${String(n).padStart(2, "0")}`, total = new Date(Date.UTC(a, m, 0)).getUTCDate();
  // Un campamento ocupa varios días; una vigilia que termina a la madrugada, uno solo.
  const ultimoDia = (e: typeof eventos[number]) => { const d = e.end ? dia(new Date(e.end.getTime() - 6 * 36e5)) : ""; return d > dia(e.start) ? d : dia(e.start); };
  // Un día se muestra una sola vez, con todos sus encuentros. Pasa a "Ya pasaron" recién cuando termina el último.
  // En la hoja del mes se marcan todos los días de cada encuentro, y llevan al día en que empieza.
  const porDia = new Map<number, typeof eventos>(), marcas = new Map<number, { desde: number; e: typeof eventos[number] }[]>();
  for (const e of eventos) {
    const d = e.start < desde ? 1 : Number(dia(e.start).slice(8)), fin = ultimoDia(e);
    porDia.set(d, [...(porDia.get(d) ?? []), e]);
    for (let n = d; n <= total && (n === d || clave(n) <= fin); n++) marcas.set(n, [...(marcas.get(n) ?? []), { desde: d, e }]);
  }
  const dias = [...porDia].sort(([x], [y]) => x - y), sigue = (es: typeof eventos) => es.some(e => ultimoDia(e) >= hoy);
  const vienen = dias.filter(([, es]) => sigue(es)), pasaron = dias.filter(([, es]) => !sigue(es));
  const horario = (e: typeof eventos[number]) => {
    const fin = e.end, largo = ultimoDia(e) !== dia(e.start), corta = (d: Date) => `${Number(dia(d).slice(8))} de ${parte(d, { month: "long" })}`;
    return <><time dateTime={e.start.toISOString()}>{largo && `${corta(e.start)}, `}{hora(e.start)}</time>{fin && <> a <time dateTime={fin.toISOString()}>{largo && `${corta(fin)}, `}{hora(fin)}</time></>} hs</>;
  };
  const falta = (n: number) => { const f = Math.round((Date.parse(clave(n)) - Date.parse(hoy)) / 864e5); return f < 0 ? "En curso" : f === 0 ? "Hoy" : f === 1 ? "Mañana" : f <= 31 ? `En ${f} días` : ""; };

  // A fin de mes ya no queda nada en esta hoja: se muestra lo primero de los meses que siguen, para que nadie crea que no hay más.
  const luego = mes === esteMes && !vienen.length ? (await proximos(hasta)).slice(0, 3) : [];

  const vacios = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7;
  const semanas = Array.from({ length: Math.ceil((vacios + total) / 7) }, (_, s) =>
    Array.from({ length: 7 }, (_, i) => { const n = s * 7 + i - vacios + 1; return n >= 1 && n <= total ? n : 0; }));
  const nombreMes = `${new Date(Date.UTC(a, m - 1, 15)).toLocaleDateString("es-AR", { month: "long", timeZone: "UTC" })} ${a}`;

  // Sin lugar cargado, es en la iglesia. En lo que ya pasó no se completa: puede haber sido en otro lado.
  const encuentro = (e: typeof eventos[number], viene: boolean) => { const donde = e.place ?? (viene ? lugar : null); return <div className="encuentro" key={e.id} id={`evento-${e.id}`}>
      <h3>{e.title}</h3><div className="cuando-fila"><p className={ultimoDia(e) === dia(e.start) ? "cuando" : "cuando largo"}>{horario(e)}</p>{e.start > ahora && <Agendar encuentro={e} />}</div>
      {donde && <p className="donde"><Icono nombre="lugar" /><span><span className="oculto">Lugar: </span>{donde}</span></p>}{e.note && <p className="nota">{e.note}</p>}</div>; };
  const lista = (ds: typeof dias, className: string) => <ol className={`dias ${className}`}>{ds.map(([n, es]) => <li key={n} id={`dia-${n}`}>
    <Fecha dia={n}>{parte(new Date(`${clave(n)}T12:00:00-03:00`), { weekday: "long" })}{className === "vienen" && falta(n) && <><br />{falta(n)}</>}</Fecha>
    <div>{es.map(e => encuentro(e, className === "vienen"))}</div></li>)}</ol>;

  // Para que Google pueda mostrar cada encuentro que viene
  const futuros = [...eventos.filter(e => e.start > ahora), ...luego];
  const ficha = { "@graph": futuros.map(e => ({
    "@type": "Event", name: e.title, startDate: e.start.toISOString(), ...(e.end ? { endDate: e.end.toISOString() } : {}),
    eventStatus: "https://schema.org/EventScheduled", ...(e.note ? { description: e.note } : {}), url: origen + enlaceEncuentro(e), image: `${origen}/opengraph-image.jpg`,
    location: { "@type": "Place", name: e.place ?? "Una Puerta a la Esperanza", address: e.place ?? lugarCompleto },
    organizer: { "@type": "Church", "@id": `${origen}/#iglesia`, name: "Una Puerta a la Esperanza", url: `${origen}/` },
  })) };

  return <div className="calendario">{futuros.length > 0 && <Ficha datos={ficha} />}<IrAlEncuentro /><CerrarAgendar /><div className="in">
    <div className="calendario-titulo"><h1>Calendario</h1><p className="bajada">Los encuentros de cada mes.</p></div>
    {/* En computadora, el mes y debajo el vitral; en celular, el vitral sube al lado del título y el versículo cierra la página */}
    <div className="calendario-lado"><div className="mes-caja">
      <div className="mes-barra">
        <Link className="btn linea" href={`?mes=${mover(-1)}`} scroll={false} rel="nofollow" aria-label="Mes anterior"><Icono nombre="anterior" /></Link>
        <h2 id="mes" aria-live="polite">{nombreMes}</h2>
        <Link className="btn linea" href={`?mes=${mover(1)}`} scroll={false} rel="nofollow" aria-label="Mes siguiente"><Icono nombre="siguiente" /></Link>
      </div>
      <table className="mes" aria-labelledby="mes">
        <thead><tr>{SEMANA.map(([corto, largo]) => <th scope="col" key={corto}><abbr title={largo}>{corto}</abbr></th>)}</tr></thead>
        <tbody>{semanas.map((semana, s) => <tr key={s}>{semana.map((n, i) => { if (!n) return <td key={i} />; const del = marcas.get(n), esHoy = clave(n) === hoy; return <td key={i} className={esHoy ? "hoy" : clave(n) < hoy ? "antes" : undefined} aria-current={esHoy ? "date" : undefined}>
          {del ? <a href={`#dia-${del[0].desde}`} aria-label={`${n}: ${del.map(({ e }) => e.title).join(", ")}`}>{n}{del.length > 1 && <i aria-hidden="true">{del.slice(0, 3).map(({ e }) => <i key={e.id} />)}</i>}</a> : n}</td>; })}</tr>)}</tbody></table>
      {mes !== esteMes && <p className="mes-volver"><Link href="/calendario" scroll={false}>Volver a este mes</Link></p>}
    </div>
      <Vitral motivo="vid" /><Cita de="Jesús, en Juan 15:5">Yo soy la vid, vosotros los&nbsp;pámpanos.</Cita></div>
    <section className="agenda" aria-label="Encuentros del mes">
      {vienen.length > 0 && <>{mes === esteMes && <h2>Lo que viene</h2>}{lista(vienen, "vienen")}</>}
      {luego.length > 0 && <><h2>Lo que viene</h2><ol className="dias vienen">{luego.map(e => <li key={e.id}>
        <Fecha dia={Number(dia(e.start).slice(8))}>{parte(e.start, { weekday: "long" })}<br />de {parte(e.start, { month: "long" })}</Fecha><div>{encuentro(e, true)}</div></li>)}</ol></>}
      {!eventos.length && !luego.length && <Vacio titulo="No hay encuentros este mes."><p>Las reuniones de todas las semanas están en <Link href="/horarios">Horarios</Link>.</p></Vacio>}
      {eventos.length + luego.length > 0 && <p className="semanales">Las reuniones de todas las semanas están en <Link href="/horarios">Horarios</Link>.</p>}
      {pasaron.length > 0 && <><h2>Ya pasaron</h2>{lista(pasaron, "pasaron")}</>}
    </section>
  </div></div>;
}
