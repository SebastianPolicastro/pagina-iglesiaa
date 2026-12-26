import type { Dia } from "@/app/admin/buffet/tipos";
import { db } from "@/lib/db";
import { dia, hora, parte } from "@/lib/fechas";

// El buffet abierto, listo para mostrar, o null. Quien la use tiene que haber comprobado antes la sesión de Gestión.
export async function buffetAbierto(): Promise<Dia | null> {
  const al = Date.now();   // antes de leer: así una respuesta demorada nunca tapa a una más nueva
  const d = await db.buffetDay.findUnique({ where: { open: true }, include: { items: { orderBy: { position: "asc" } }, orders: { orderBy: { number: "asc" }, include: { lines: { orderBy: { item: { position: "asc" } } } } } } });
  return d && {
    al, id: d.id, titulo: parte(d.openedAt, { weekday: "long", day: "numeric" }), viejo: dia(d.openedAt) !== dia(new Date()),
    items: d.items.map(({ id, name, price, available }) => ({ id, name, price, available })),
    pedidos: d.orders.map(o => ({
      id: o.id, number: o.number, name: o.name, note: o.note, total: o.total, paidCash: o.paidCash, paidTransfer: o.paidTransfer, hora: hora(o.createdAt), entregado: !!o.deliveredAt, anulado: !!o.cancelledAt,
      lines: o.lines.map(({ itemId, name, price, quantity, delivered }) => ({ itemId, name, price, quantity, delivered })),
    })),
  };
}
