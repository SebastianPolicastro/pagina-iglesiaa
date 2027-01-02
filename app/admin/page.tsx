import Papelera from "./Papelera";
import Pestanas from "./Pestanas";
import Registro from "./Registro";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { fecha } from "@/lib/fechas";
import { requireAdmin } from "@/lib/auth";
import { examenesDe } from "@/lib/examenes";
import { DIAS_EN_PAPELERA } from "@/lib/papelera";
import { AREAS, nombreArea } from "@/lib/areas";
import { guardar, borrarUno, borrarVarios, salir } from "./actions";
import { ERRORES, esConfirmacion } from "./avisos";
import Borrador, { OlvidarBorrador } from "./Borrador";
import { Confirmar, Todos } from "./Controles";
import SubirPdf from "./SubirPdf";
import BotonEnviar from "../ui/BotonEnviar";
import Icono from "../ui/Icono";
import { Aviso, Vacio } from "../ui/Mensajes";
export const metadata = { title: "Gestión", robots: { index: false } };
export const dynamic = "force-dynamic";
const POR_PAGINA = 10;
const TABS = ["material", "anuncios", "eventos", "papelera", "registro"];
type SP = { tab?: string; q?: string; cat?: string; p?: string; ok?: string; envio?: string; error?: string };
export default async function Admin({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sp = await searchParams;
  const tab = TABS.includes(sp.tab ?? "") ? sp.tab! : "material";
  const q = (typeof sp.q === "string" ? sp.q : "").slice(0, 100).trim(), cat = AREAS.find(a => a.id === sp.cat)?.id ?? "";
  const requestedPage = typeof sp.p === "string" && /^\d{1,6}$/.test(sp.p) ? Number(sp.p) : 1;
  const pag = Math.max(1, Math.min(100000, requestedPage));
  const url = (o: Record<string, string>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ tab, q, cat, ...o })) if (v && !(k === "p" && v === "1")) p.set(k, v);
    return `/admin?${p}`;
  };
  const filtro = q ? { title: { contains: q, mode: "insensitive" as const } } : {};
  const page = { skip: (pag - 1) * POR_PAGINA, take: POR_PAGINA };
  let total = 0, filas: { id: string; titulo: string; detalle: string }[] = [], tipo = "material";
  if (tab === "material") {
    const where = { ...filtro, ...(cat ? { area: cat as never } : {}) };
    const [cantidad, materiales] = await Promise.all([
      db.material.count({ where }),
      db.material.findMany({ where, orderBy: { date: "desc" }, ...page }),
    ]);
    const propios = await db.exam.findMany({ where: { materialId: { in: materiales.map(m => m.id) } }, select: { materialId: true } });
    total = cantidad;
    filas = materiales.map(m => { const n = examenesDe(m).length + propios.filter(e => e.materialId === m.id).length; return { id: m.id, titulo: m.title, detalle: `${nombreArea(m.area)}${[", sin examen", ", con examen"][n] ?? `, ${n} exámenes`}` }; });
  } else if (tab === "anuncios") {
    tipo = "anuncio";
    const [cantidad, publicaciones] = await Promise.all([
      db.post.count({ where: filtro }),
      db.post.findMany({ where: filtro, orderBy: { date: "desc" }, ...page }),
    ]);
    total = cantidad;
    filas = publicaciones.map(p => ({ id: p.id, titulo: p.title, detalle: fecha(p.date) }));
  } else if (tab === "eventos") {
    tipo = "evento";
    const [cantidad, eventos] = await Promise.all([
      db.event.count({ where: filtro }),
      db.event.findMany({ where: filtro, orderBy: { start: "desc" }, ...page }),
    ]);
    total = cantidad;
    filas = eventos.map(e => ({ id: e.id, titulo: e.title, detalle: fecha(e.start) }));
  }
  const aviso = `Deja de verse en el sitio. Podés recuperarlo desde la Papelera durante ${DIAS_EN_PAPELERA} días.`;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  // Pasa al eliminar todo lo de la última página: se vuelve a la última que existe.
  if (pag > paginas) redirect(url({ p: String(paginas), ...(esConfirmacion(sp.ok) ? { ok: sp.ok } : {}) }));
  return <section className="panel"><div className="in">
    <div className="panel-cabeza"><h1>Gestión</h1><form action={salir}><BotonEnviar className="btn linea chico" enviando="Cerrando…"><Icono nombre="salir" />Cerrar sesión</BotonEnviar></form></div>
    {esConfirmacion(sp.ok) && <Aviso tono="listo">{sp.ok}</Aviso>}
    {sp.error && ERRORES[sp.error] && <Aviso tono="error">{ERRORES[sp.error]}</Aviso>}
    <Pestanas actual={tab} />
    {typeof sp.envio === "string" && <OlvidarBorrador envio={sp.envio} />}
    {tab === "registro" ? <Registro /> : tab === "papelera" ? <Papelera /> : <div className="panel-cuerpo">
      <div>
        {tab === "material" && <SubirPdf />}
        {tab === "anuncios" && <form className="formulario panel-form" action={guardar}><h2>Nuevo anuncio</h2><Borrador clave="anuncio" /><input type="hidden" name="tipo" value="anuncio" /><input type="hidden" name="volver" value={url({})} />
          <div className="campo"><label htmlFor="anuncio-titulo">Título</label><input id="anuncio-titulo" name="title" maxLength={160} pattern=".*\S.*" title="Escribí un título" required /></div>
          <div className="campo"><label htmlFor="anuncio-texto">Texto</label><textarea id="anuncio-texto" name="body" rows={7} maxLength={10000} required /></div><BotonEnviar enviando="Publicando…">Publicar anuncio</BotonEnviar></form>}
        {tab === "eventos" && <form className="formulario panel-form" action={guardar}><h2>Nuevo evento</h2><Borrador clave="evento" /><input type="hidden" name="tipo" value="evento" /><input type="hidden" name="volver" value={url({})} />
          <div className="campo"><label htmlFor="evento-titulo">Título</label><input id="evento-titulo" name="title" maxLength={160} pattern=".*\S.*" title="Escribí un título" required /></div>
          <div className="campo"><label htmlFor="evento-inicio">Fecha y hora</label><input id="evento-inicio" type="datetime-local" name="start" required /></div>
          <div className="campo"><label htmlFor="evento-fin">Termina (opcional)</label><input id="evento-fin" type="datetime-local" name="end" /></div>
          <div className="campo"><label htmlFor="evento-lugar">Lugar (vacío: Cochabamba 3116, Boedo)</label><input id="evento-lugar" name="place" maxLength={160} /></div>
          <div className="campo"><label htmlFor="evento-nota">Descripción corta</label><input id="evento-nota" name="body" maxLength={1000} /></div><BotonEnviar enviando="Agregando…">Agregar evento</BotonEnviar></form>}
      </div>
      <div className="panel-lista">
        <div className="panel-buscar"><h2>{total} {tipo === "material" ? (total === 1 ? "material" : "materiales") : `${tipo}${total === 1 ? "" : "s"}`}</h2>
          <form method="get" role="search"><input type="hidden" name="tab" value={tab} />{cat && <input type="hidden" name="cat" value={cat} />}
            <input type="search" name="q" defaultValue={q} placeholder="Buscar por título" aria-label="Buscar por título" /><button className="btn linea chico"><Icono nombre="buscar" />Buscar</button></form></div>
        {tab === "material" && <nav className="filtros" aria-label="Filtrar por destinatario"><a href={url({ cat: "", p: "1" })} aria-current={!cat ? "true" : undefined}><span className="firme" data-texto="Todos">Todos</span></a>
          {AREAS.map(a => <a key={a.id} href={url({ cat: a.id, p: "1" })} aria-current={cat === a.id ? "true" : undefined}><span className="firme" data-texto={a.nombre}>{a.nombre}</span></a>)}</nav>}
        <form>
          <button type="submit" disabled hidden aria-hidden="true" />
          <input type="hidden" name="tipo" value={tipo} /><input type="hidden" name="volver" value={url({ p: String(pag) })} />
          {filas.length > 0 && <div className="masivo"><Todos />
            <Confirmar varios accion={borrarVarios} titulo="" mensaje={aviso} className="btn linea chico">Eliminar seleccionados</Confirmar></div>}
          {filas.map(x => <div className="item" key={x.id}>
            <input type="checkbox" name="ids" value={x.id} aria-label={`Seleccionar ${x.titulo}`} />
            <div className="info"><b>{x.titulo}</b><small>{x.detalle}</small></div>
            <div className="acc"><a className="btn texto" href={`/admin/editar/${tipo}/${x.id}`} aria-label={`Editar ${x.titulo}`}>Editar</a>
              <Confirmar accion={borrarUno.bind(null, x.id)} titulo={`¿Eliminar “${x.titulo}”?`} mensaje={aviso} className="btn texto quitar" aria-label={`Eliminar ${x.titulo}`}>Eliminar</Confirmar></div></div>)}
          {!filas.length && <Vacio titulo={q || cat ? "No hay resultados." : `Todavía no hay ${tab === "material" ? "materiales" : tab}.`}>
            {q || cat ? <p><a href={`/admin?tab=${tab}`}>Quitar la búsqueda y los filtros</a></p> : <p>Cargá el primero con el formulario.</p>}</Vacio>}
        </form>
        {paginas > 1 && <nav className="paginas" aria-label="Páginas">
          {pag > 1 ? <a className="btn linea chico" href={url({ p: String(pag - 1) })}><Icono nombre="anterior" />Anterior</a> : <span />}
          <span>Página {pag} de {paginas}</span>
          {pag < paginas ? <a className="btn linea chico" href={url({ p: String(pag + 1) })}>Siguiente<Icono nombre="siguiente" /></a> : <span />}</nav>}
      </div>
    </div>}
  </div></section>;
}
