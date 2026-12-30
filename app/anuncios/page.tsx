import Link from "next/link";
import { parte } from "@/lib/fechas";
import { anuncios } from "@/lib/publico";
import { sitio } from "@/lib/sitio";
import { instagram } from "@/lib/enlaces";
import Cita from "@/app/ui/Cita";
import Encabezado from "@/app/ui/Encabezado";
import Fecha from "@/app/ui/Fecha";
import { Vacio } from "@/app/ui/Mensajes";
import NuevaPestana from "@/app/ui/NuevaPestana";
import Vitral from "@/app/ui/Vitral";

export const dynamic = "force-dynamic";
export const metadata = { title: "Anuncios y novedades de la iglesia", description: "Novedades, avisos y actividades de la iglesia cristiana Una Puerta a la Esperanza, en Boedo, Buenos Aires." };

const POR_PAGINA = 20;
type Post = { id: string; title: string; body: string; date: Date };
const Anuncio = ({ p }: { p: Post }) => <article className="anuncio">
  <Fecha dia={Number(parte(p.date, { day: "numeric" }))}><time dateTime={p.date.toISOString()}>{parte(p.date, { month: "long" })}<br />{parte(p.date, { year: "numeric" })}</time></Fecha>
  <div><h2>{p.title}</h2><p>{p.body}</p></div></article>;

export default async function Anuncios({ searchParams }: { searchParams: Promise<{ p?: string }> }) {
  const p = (await searchParams).p, pagina = typeof p === "string" && /^[1-9]\d{0,3}$/.test(p) ? Number(p) : 1;
  // Se pide uno de más para saber si hay otra página.
  const filas = await anuncios((pagina - 1) * POR_PAGINA, POR_PAGINA + 1);
  const [ultimo, ...anteriores] = filas.slice(0, POR_PAGINA), hayMas = filas.length > POR_PAGINA;
  return <><Encabezado className={ultimo ? "con-anuncio" : "con-arco"} titulo="Anuncios" bajada="Lo que está pasando en nuestra iglesia.">
      {ultimo ? <Anuncio p={ultimo} /> : <Vitral motivo="tumba" />}</Encabezado>
    {anteriores.length > 0 && <section className="in anteriores" aria-label="Anuncios anteriores">{anteriores.map(p => <Anuncio key={p.id} p={p} />)}</section>}
    {(hayMas || pagina > 1) && <nav className="in anuncios-paginas" aria-label="Más anuncios">
      {pagina > 1 && <Link className="btn linea" href={pagina === 2 ? "/anuncios" : `?p=${pagina - 1}`}>Más nuevos</Link>}
      {hayMas && <Link className="btn linea" href={`?p=${pagina + 1}`}>Más viejos</Link>}</nav>}
    {!ultimo && <section className="seccion"><div className="in sin-material"><Cita de="Lucas 24:6">No está aquí, mas ha&nbsp;resucitado.</Cita><Vacio titulo={pagina > 1 ? "No hay más anuncios." : "Todavía no hay anuncios."}><p>Lo que viene está en el <Link href="/calendario">Calendario</Link>. También podés seguirnos en Instagram: <a href={instagram(sitio.instagram)} target="_blank" rel="noreferrer">@{sitio.instagram}<NuevaPestana /></a>.</p></Vacio></div></section>}
    {ultimo && <Cita cierre de="Lucas 24:6">No está aquí, mas ha&nbsp;resucitado.</Cita>}</>;
}
