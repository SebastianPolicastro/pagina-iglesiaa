import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { dia, hora, parte } from "@/lib/fechas";
import { salir } from "../actions";
import Pestanas from "../Pestanas";
import BotonEnviar from "@/app/ui/BotonEnviar";
import Icono from "@/app/ui/Icono";
import Abrir from "./Abrir";
import Buffet from "./Buffet";
export const metadata = { title: "Buffet", robots: { index: false } };
export const dynamic = "force-dynamic";
const nombreDia = (d: Date) => parte(d, { weekday: "long", day: "numeric" });

export default async function PaginaBuffet() {
  await requireAdmin();
  const [actual, ultimo] = await Promise.all([
    db.buffetDay.findUnique({ where: { open: true }, include: { items: { orderBy: { position: "asc" } }, orders: { orderBy: { number: "asc" }, include: { lines: { orderBy: { item: { position: "asc" } } } } } } }),
    db.buffetDay.findFirst({ where: { items: { some: {} } }, orderBy: { openedAt: "desc" }, select: { id: true, openedAt: true } }),
  ]);
  return <section className="panel buffet"><div className="in">
    <div className="panel-cabeza"><h1>Gestión</h1><form action={salir}><BotonEnviar className="btn linea chico" enviando="Cerrando…"><Icono nombre="salir" />Cerrar sesión</BotonEnviar></form></div>
    <Pestanas actual="buffet" />
    {actual
      ? <Buffet key={actual.id} dia={{
        id: actual.id, titulo: nombreDia(actual.openedAt), viejo: dia(actual.openedAt) !== dia(new Date()),
        items: actual.items.map(({ id, name, price, available }) => ({ id, name, price, available })),
        pedidos: actual.orders.map(o => ({
          id: o.id, number: o.number, name: o.name, note: o.note, total: o.total, paidCash: o.paidCash, paidTransfer: o.paidTransfer, hora: hora(o.createdAt), entregado: !!o.deliveredAt, anulado: !!o.cancelledAt,
          lines: o.lines.map(({ itemId, name, price, quantity, delivered }) => ({ itemId, name, price, quantity, delivered })),
        })),
      }} />
      : <Abrir hayMenu={!!ultimo} deHoy={ultimo && dia(ultimo.openedAt) === dia(new Date()) ? ultimo.id : null} />}
  </div></section>;
}
