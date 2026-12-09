import { db, fecha } from "@/lib/db";
export const dynamic = "force-dynamic";
const dia = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" });
export default async function Calendario({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const q = (await searchParams).mes;
  const mes = typeof q === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(q) ? q : dia(new Date()).slice(0, 7);
  const [a, m] = mes.split("-").map(Number);
  const mover = (n: number) => new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
  const desde = new Date(`${mes}-01T00:00:00-03:00`);
  const [siguienteAnio, siguienteMes] = m === 12 ? [a + 1, 1] : [a, m + 1];
  const hasta = new Date(`${siguienteAnio}-${String(siguienteMes).padStart(2, "0")}-01T00:00:00-03:00`);
  const eventos = await db.event.findMany({ where: { start: { gte: desde, lt: hasta } }, orderBy: { start: "asc" } });
  const porDia = new Map<number, string[]>();
  for (const e of eventos) { const d = Number(dia(e.start).slice(8)); porDia.set(d, [...(porDia.get(d) ?? []), e.title]); }
  const vacios = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7;
  const total = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return <><section className="oscuro portada"><div className="in"><h1>Calendario</h1><p className="bajada">Los encuentros de cada mes.</p></div></section>
    <section><div className="in">
    <h2>{new Date(Date.UTC(a, m - 1, 15)).toLocaleDateString("es-AR", { month: "long", year: "numeric", timeZone: "UTC" })}</h2>
    <p><a className="btn linea" href={`?mes=${mover(-1)}`}>Mes anterior</a><a className="btn linea" href={`?mes=${mover(1)}`}>Mes siguiente</a></p>
    <div className="mes" role="grid" aria-label="Calendario del mes">{["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map(d => <div className="cab" role="columnheader" key={d}>{d}</div>)}
      {Array.from({ length: vacios }, (_, i) => <div key={`v${i}`} />)}
      {Array.from({ length: total }, (_, i) => <div key={i} role="gridcell" aria-label={`Dia ${i + 1}`} className={porDia.has(i + 1) ? "hay" : ""}><b>{i + 1}</b>{porDia.get(i + 1)?.map((t, k) => <span className="ev" key={k}>{t}</span>)}</div>)}</div>
    {eventos.map(e => <div className="fila" key={e.id}><h3>{e.title}</h3><p>{fecha(e.start)}<br />{e.note}</p></div>)}
    {!eventos.length && <p>No hay eventos este mes.</p>}</div></section></>;
}
