import { db, fecha } from "@/lib/db";
import { activeSessions, requireAdmin } from "@/lib/auth";
import { AREAS, nombreArea } from "@/lib/areas";
import { guardar, borrarUno, borrarVarios, salir, revocarSesion } from "./actions";
import { Confirmar, Todos } from "./Controles";
import SubirPdf from "./SubirPdf";
export const dynamic = "force-dynamic";
const POR_PAGINA = 10;
const TABS = [["material", "Material"], ["anuncios", "Anuncios"], ["eventos", "Eventos"]];
type SP = { tab?: string; q?: string; cat?: string; p?: string; ok?: string };
export default async function Admin({ searchParams }: { searchParams: Promise<SP> }) {
  await requireAdmin();
  const sessionsAndAudit = Promise.all([
    activeSessions(),
    db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  const sp = await searchParams;
  const tab = TABS.some(t => t[0] === sp.tab) ? sp.tab! : "material";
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
    total = cantidad;
    filas = materiales.map(m => ({ id: m.id, titulo: m.title, detalle: `${nombreArea(m.area)}${m.formUrl ? " · con examen" : " · sin examen"}` }));
  } else if (tab === "anuncios") {
    tipo = "anuncio";
    const [cantidad, publicaciones] = await Promise.all([
      db.post.count({ where: filtro }),
      db.post.findMany({ where: filtro, orderBy: { date: "desc" }, ...page }),
    ]);
    total = cantidad;
    filas = publicaciones.map(p => ({ id: p.id, titulo: p.title, detalle: fecha(p.date) }));
  } else {
    tipo = "evento";
    const [cantidad, eventos] = await Promise.all([
      db.event.count({ where: filtro }),
      db.event.findMany({ where: filtro, orderBy: { start: "desc" }, ...page }),
    ]);
    total = cantidad;
    filas = eventos.map(e => ({ id: e.id, titulo: e.title, detalle: fecha(e.start) }));
  }
  const [sessions, auditLogs] = await sessionsAndAudit;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  return <section><div className="in">
    <div className="cabeza"><h1>Gestión</h1><form action={salir}><button className="btn linea chico">Cerrar sesión</button></form></div>
    {sp.ok && <p role="status" className="aviso">{sp.ok}</p>}
    <nav className="tabs">{TABS.map(([k, n]) => <a key={k} href={`/admin?tab=${k}`} aria-current={tab === k ? "page" : undefined}>{n}</a>)}</nav>
    {tab === "material" && <SubirPdf />}
    {tab === "anuncios" && <form className="card" action={guardar}><h2>Nuevo anuncio</h2><input type="hidden" name="tipo" value="anuncio" /><input type="hidden" name="volver" value={url({})} />
      <label>Título<input name="title" maxLength={160} required /></label><label>Texto<textarea name="body" rows={4} maxLength={10000} required /></label><button className="btn">Publicar anuncio</button></form>}
    {tab === "eventos" && <form className="card" action={guardar}><h2>Nuevo evento</h2><input type="hidden" name="tipo" value="evento" /><input type="hidden" name="volver" value={url({})} />
      <label>Título<input name="title" maxLength={160} required /></label><label>Fecha y hora<input type="datetime-local" name="start" required /></label>
      <label>Descripción corta<input name="body" maxLength={1000} /></label><button className="btn">Agregar evento</button></form>}
    <h2>{total} {total === 1 ? "elemento" : "elementos"}</h2>
    <form className="barra" method="get"><input type="hidden" name="tab" value={tab} />{cat && <input type="hidden" name="cat" value={cat} />}
      <input type="search" name="q" defaultValue={q} placeholder="Buscar por título" aria-label="Buscar" /><button className="btn chico">Buscar</button></form>
    {tab === "material" && <div className="chips"><a href={url({ cat: "", p: "1" })} aria-current={!cat ? "true" : undefined}>Todos</a>
      {AREAS.map(a => <a key={a.id} href={url({ cat: a.id, p: "1" })} aria-current={cat === a.id ? "true" : undefined}>{a.nombre}</a>)}</div>}
    <form className="lista">
      <input type="hidden" name="tipo" value={tipo} /><input type="hidden" name="volver" value={url({ p: String(pag) })} />
      {filas.length > 0 && <div className="masivo"><Todos />
        <Confirmar mensaje="¿Eliminar los elementos seleccionados? No se puede deshacer." className="btn linea chico" formAction={borrarVarios}>Eliminar seleccionados</Confirmar></div>}
      {filas.map(x => <div className="item" key={x.id}>
        <input type="checkbox" name="ids" value={x.id} aria-label={`Seleccionar ${x.titulo}`} />
        <div className="info"><b>{x.titulo}</b><small>{x.detalle}</small></div>
        <div className="acc"><a className="btn linea chico" href={`/admin/editar/${tipo}/${x.id}`}>Editar</a>
          <Confirmar mensaje="¿Eliminar este elemento? No se puede deshacer." className="btn linea chico peligro" formAction={borrarUno.bind(null, x.id)}>Eliminar</Confirmar></div></div>)}
      {!filas.length && <p>No hay resultados.</p>}
    </form>
    {paginas > 1 && <div className="pag">
      {pag > 1 ? <a className="btn linea chico" href={url({ p: String(pag - 1) })}>Anterior</a> : <span />}
      <span>Página {pag} de {paginas}</span>
      {pag < paginas ? <a className="btn linea chico" href={url({ p: String(pag + 1) })}>Siguiente</a> : <span />}</div>}
    <section className="card"><h2>Sesiones activas</h2>
      {!sessions.length && <p>No hay sesiones activas.</p>}
      {sessions.map((s) => <form className="item" action={revocarSesion} key={s.id}>
        <input type="hidden" name="sessionId" value={s.id} />
        <div className="info"><b>{s.role === "admin" ? "Administrador" : "Líder"} · {s.subject}</b><small>Iniciada {fecha(s.createdAt)} · vence {fecha(s.expiresAt)}</small></div>
        <button className="btn linea chico">Revocar</button>
      </form>)}
    </section>
    <section className="card"><h2>Actividad reciente</h2>
      {!auditLogs.length && <p>TodavÃ­a no hay actividad registrada.</p>}
      {auditLogs.map((entry) => <div className="item" key={entry.id}>
        <div className="info"><b>{entry.action} · {entry.entity} · {entry.entityId}</b><small>Usuario {entry.actorId} · {fecha(entry.createdAt)}</small></div>
      </div>)}
    </section>
  </div></section>;
}
