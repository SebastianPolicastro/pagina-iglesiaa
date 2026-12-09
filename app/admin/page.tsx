import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { guardar, borrar } from "./actions";
import SubirPdf from "./SubirPdf";
function Borrar({ tipo, id }: { tipo: string; id: string }) {
  return <details><summary>Eliminar</summary><form action={borrar}><input type="hidden" name="tipo" value={tipo} /><input type="hidden" name="id" value={id} /><button className="btn linea">Sí, eliminar</button></form></details>;
}
export default async function Admin({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireAdmin();
  const { ok, error } = await searchParams;
  const materiales = await db.material.findMany({ orderBy: { date: "desc" } });
  const posts = await db.post.findMany({ orderBy: { date: "desc" } });
  const eventos = await db.event.findMany({ orderBy: { start: "asc" } });
  return <div className="in angosto"><section><h1>Panel</h1>
    {ok && <p role="status">Guardado.</p>}{error && <p role="alert">Ese link no es de Google Forms. Copialo desde el botón Enviar del formulario.</p>}
    <p><a href="#material">Material</a> | <a href="#anuncios">Anuncios</a> | <a href="#eventos">Eventos</a></p></section>
    <section id="material"><SubirPdf />
      {materiales.map(m => <div key={m.id} className="fila"><div><h3>{m.title}</h3><p>{m.area === "LIDERES" ? "Líderes" : "Miembros"}</p><Borrar tipo="material" id={m.id} /></div>
        <form action={guardar}><input type="hidden" name="tipo" value="examen" /><input type="hidden" name="id" value={m.id} />
          <label>Link del examen (Google Forms)<input type="url" name="url" defaultValue={m.formUrl ?? ""} /></label><button className="btn">Guardar link</button></form></div>)}</section>
    <section id="anuncios"><h2>Publicar anuncio</h2><form action={guardar}><input type="hidden" name="tipo" value="anuncio" />
      <label>Título<input name="title" required /></label><label>Texto<textarea name="body" rows={4} required /></label><button className="btn">Publicar anuncio</button></form>
      {posts.map(p => <div key={p.id} className="fila"><h3>{p.title}</h3><Borrar tipo="anuncio" id={p.id} /></div>)}</section>
    <section id="eventos"><h2>Agregar evento</h2><form action={guardar}><input type="hidden" name="tipo" value="evento" />
      <label>Título<input name="title" required /></label><label>Fecha y hora<input type="datetime-local" name="start" required /></label><label>Descripción corta<input name="body" /></label><button className="btn">Agregar evento</button></form>
      {eventos.map(e => <div key={e.id} className="fila"><h3>{e.title}</h3><Borrar tipo="evento" id={e.id} /></div>)}</section></div>;
}
