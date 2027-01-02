import { ultimaCopia } from "@/lib/copias";
import { db } from "@/lib/db";
import { fecha, fechaBreve } from "@/lib/fechas";
import { activeSessions } from "@/lib/auth";
import { AYUDANTE } from "@/lib/buffet-acceso";
import { revocarSesion } from "./actions";
import BotonEnviar from "../ui/BotonEnviar";
import { Aviso } from "../ui/Mensajes";

const ACCIONES: Record<string, string> = { create: "Creó", update: "Editó", delete: "Eliminó", revoke: "Cerró", restore: "Recuperó", enable: "Activó", disable: "Desactivó", open: "Abrió", close: "Cerró", reopen: "Reabrió", cancel: "Eliminó", refund: "Devolvió o quitó un pago de" };
const ENTIDADES: Record<string, string> = { material: "un material", anuncio: "un anuncio", evento: "un evento", serie: "un evento que se repite", examen: "un examen", codigos: "códigos o notas de un examen", session: "una sesión", verificacion: "la verificación en dos pasos", buffet: "el buffet", buffets: "los buffets guardados", pedido: "un pedido del buffet" };

// La clave de líderes y el código del buffet los usan varias personas: no se sabe quién es cada una.
const COMPARTIDOS: Record<string, [string, string]> = { lider: ["Líderes", "Acceso con clave compartida"], buffet: ["Ayudante del buffet", "Entró con el código"] };

// Sesiones abiertas, copia de seguridad y últimos cambios. Muestra emails y títulos en lugar de códigos internos cuando existen.
export default async function Registro() {
  const [sesiones, cambios, copia] = await Promise.all([activeSessions(), db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }), ultimaCopia().catch(() => undefined)]);
  const ids = cambios.map(c => c.entityId), donde = { where: { id: { in: ids } }, select: { id: true, title: true } };
  const [admins, ...contenidos] = await Promise.all([
    db.admin.findMany({ where: { id: { in: [...sesiones.map(s => s.subject), ...cambios.map(c => c.actorId)] } }, select: { id: true, email: true } }),
    db.material.findMany(donde), db.post.findMany(donde), db.event.findMany(donde), db.exam.findMany(donde),
    db.event.findMany({ where: { serie: { in: ids } }, distinct: ["serie"], select: { serie: true, title: true } }).then(es => es.map(e => ({ id: e.serie!, title: e.title }))),
  ]);
  const email = new Map(admins.map(a => [a.id, a.email])), titulo = new Map(contenidos.flat().map(c => [c.id, c.title]));
  const quien = (s: { role: string; subject: string }) => COMPARTIDOS[s.role]?.[0] ?? email.get(s.subject) ?? s.subject;
  return <div className="panel-registro">
    <section className="registro-copia"><h2>Copia de seguridad</h2>
      <p>Todo lo que cargás en el sitio se guarda solo cada noche. {copia ? `La última copia es del ${fecha(copia.cuando)}.` : copia === null ? "La primera se guarda esta noche." : "Ahora no se pudo ver cuál es la última."}</p>
      {copia && copia.dias > 1 && <Aviso tono="error">Hace {copia.dias} días que no se guarda. Avisale a quien mantiene el sitio.</Aviso>}
      {copia && <><a className="btn linea chico" href="/admin/copia" download>Descargar copia</a><p className="suave">Trae los PDF y nombres de personas: guardala en un lugar privado.</p></>}
    </section>
    <section><h2>Sesiones activas</h2>
      <p className="registro-seguridad">Protegé tu ingreso con un código del teléfono: <a href="/admin/verificacion">verificación en dos pasos</a>.</p>
      {!sesiones.length && <p>No hay sesiones activas.</p>}
      {sesiones.map(s => <form className="item" action={revocarSesion} key={s.id}>
        <input type="hidden" name="sessionId" value={s.id} />
        <div className="info"><b>{quien(s)}</b><small>{COMPARTIDOS[s.role]?.[1] ?? "Administrador"}</small><small><span className="junto">Desde el {fechaBreve(s.createdAt)},</span> <span className="junto">vence el {fechaBreve(s.expiresAt)}</span></small></div>
        <BotonEnviar className="btn linea chico" enviando="Cerrando…" aria-label={`Cerrar la sesión de ${quien(s)}`}>Cerrar</BotonEnviar>
      </form>)}
    </section>
    <section><h2>Actividad reciente</h2>
      {!cambios.length && <p>Todavía no hay actividad registrada.</p>}
      {cambios.map(c => <div className="item" key={c.id} title={`Código ${c.entityId}`}>
        <div className="info"><b>{ACCIONES[c.action] ?? c.action} {ENTIDADES[c.entity] ?? c.entity}{titulo.has(c.entityId) && `: ${titulo.get(c.entityId)}`}</b>
          <small>{email.get(c.actorId) ?? (c.actorId === AYUDANTE ? "Un ayudante del buffet" : c.actorId)}, {fechaBreve(c.createdAt)}</small></div>
      </div>)}
    </section>
  </div>;
}
