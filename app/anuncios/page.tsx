import { db } from "@/lib/db";
import { sitio } from "@/lib/sitio";
import { instagram } from "@/lib/enlaces";
import Encabezado from "@/app/ui/Encabezado";
import Fecha from "@/app/ui/Fecha";
import { Vacio } from "@/app/ui/Mensajes";

export const dynamic = "force-dynamic";
export const metadata = { title: "Anuncios" };

const parte = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("es-AR", { ...o, timeZone: "America/Argentina/Buenos_Aires" });
type Post = { id: string; title: string; body: string; date: Date };
const Anuncio = ({ p }: { p: Post }) => <article className="anuncio">
  <Fecha dia={Number(parte(p.date, { day: "numeric" }))}><time dateTime={p.date.toISOString()}>{parte(p.date, { month: "long" })}<br />{parte(p.date, { year: "numeric" })}</time></Fecha>
  <div><h2>{p.title}</h2><p>{p.body}</p></div></article>;

export default async function Anuncios() {
  const [ultimo, ...anteriores] = await db.post.findMany({ orderBy: { date: "desc" } });
  return <><Encabezado className="con-anuncio" titulo="Anuncios" bajada="Lo que está pasando en nuestra iglesia.">
      {ultimo && <Anuncio p={ultimo} />}</Encabezado>
    {anteriores.length > 0 && <section className="in anteriores" aria-label="Anuncios anteriores">{anteriores.map(p => <Anuncio key={p.id} p={p} />)}</section>}
    {!ultimo && <section className="in seccion"><Vacio titulo="Todavía no hay anuncios."><p>También podés seguirnos en Instagram: <a href={instagram(sitio.instagram)} target="_blank" rel="noreferrer">@{sitio.instagram}</a>.</p></Vacio></section>}</>;
}
