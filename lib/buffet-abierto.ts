import type { Dia } from "@/app/admin/buffet/tipos";
import { db } from "@/lib/db";
import { dia, hora, parte } from "@/lib/fechas";

// El buffet abierto, listo para mostrar, o null. Quien la use tiene que haber comprobado antes la sesión de Gestión.
export async function buffetAbierto(): Promise<Dia | null> {
  // Todo en una misma foto de la base: nunca un pedido nuevo con renglones viejos, y la versión corresponde justo a lo que se lee.
  const d = await db.$transaction(tx => tx.buffetDay.findUnique({ where: { open: true }, include: { items: { orderBy: { position: "asc" } }, orders: { orderBy: { number: "asc" }, include: { lines: { orderBy: { item: { position: "asc" } } } } } } }), { isolationLevel: "RepeatableRead" });
  return d && {
    rev: d.rev, id: d.id, titulo: parte(d.openedAt, { weekday: "long", day: "numeric" }), viejo: dia(d.openedAt) !== dia(new Date()),
    items: d.items.map(({ id, name, price, available, station }) => ({ id, name, price, available, station })),
    pedidos: d.orders.map(o => ({
      id: o.id, number: o.number, name: o.name, note: o.note, total: o.total, paidCash: o.paidCash, paidTransfer: o.paidTransfer, hora: hora(o.createdAt), entregado: !!o.deliveredAt, anulado: !!o.cancelledAt,
      lines: o.lines.map(({ itemId, name, price, quantity, delivered, started, ready }) => ({ itemId, name, price, quantity, delivered, started, ready })),
    })),
  };
}
