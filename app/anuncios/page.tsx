import { db, fecha } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function Anuncios() {
  const posts = await db.post.findMany({ orderBy: { date: "desc" } });
  return <><section className="oscuro portada"><div className="in"><h1>Anuncios</h1><p className="bajada">Lo que está pasando en nuestra iglesia.</p></div></section>
    <section><div className="in">
    {posts.map(p => <article className="fila" key={p.id}><div><h2>{p.title}</h2><small>{fecha(p.date)}</small></div><p style={{ whiteSpace: "pre-line" }}>{p.body}</p></article>)}
    {!posts.length && <p>Todavía no hay anuncios.</p>}</div></section></>;
}
