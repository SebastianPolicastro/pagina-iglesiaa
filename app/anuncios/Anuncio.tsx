import { parte } from "@/lib/fechas";
import Compartir from "@/app/ui/Compartir";
import Fecha from "@/app/ui/Fecha";

type Post = { id: string; title: string; body: string; date: Date };
export default function Anuncio({ p }: { p: Post }) {
  return <article className="anuncio">
    <Fecha dia={Number(parte(p.date, { day: "numeric" }))}><time dateTime={p.date.toISOString()}>{parte(p.date, { month: "long" })}<br />{parte(p.date, { year: "numeric" })}</time></Fecha>
    <div><h2>{p.title}</h2><p>{p.body}</p><Compartir ruta={`/anuncios/${p.id}`} texto={p.title} que={p.title} /></div></article>;
}
