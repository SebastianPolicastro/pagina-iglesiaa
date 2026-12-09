import { AREAS } from "@/lib/areas";
export default function Capacitaciones() {
  return <><section className="oscuro portada"><div className="in"><h1>Capacitaciones</h1><p className="bajada">Crecer en la fe, paso a paso.</p></div></section>
    <section><div className="in dos puertas cuatro">{AREAS.map(a =>
      <a key={a.slug} href={`/capacitaciones/${a.slug}`}><h2>{a.nombre}</h2>{a.texto}</a>)}</div></section></>;
}
