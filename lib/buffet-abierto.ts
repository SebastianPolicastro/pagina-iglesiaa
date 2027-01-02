import type { Dia, Pedido } from "@/app/admin/buffet/tipos";
import type { BuffetLine, BuffetOrder } from "@prisma/client";
import { quedoAbierto } from "@/lib/buffet.mjs";
import { db } from "@/lib/db";
import { hora, parte } from "@/lib/fechas";

// A los dos meses se borran los pedidos, con sus nombres y pagos. Queda la lista de comidas, para copiarla la próxima vez.
export function borrarPedidosViejos() {
  const lt = new Date();
  lt.setMonth(lt.getMonth() - 2);
  return db.buffetOrder.deleteMany({ where: { createdAt: { lt } } });
}

const comoPedido = (o: BuffetOrder & { lines: BuffetLine[] }): Pedido => ({
  id: o.id, number: o.number, name: o.name, note: o.note, total: o.total, paidCash: o.paidCash, paidTransfer: o.paidTransfer, hora: hora(o.createdAt), entregado: !!o.deliveredAt, anulado: !!o.cancelledAt,
  lines: o.lines.map(({ itemId, name, note, price, quantity, delivered, started, ready }) => ({ itemId, name, note, price, quantity, delivered, started, ready })),
});

// Los buffets cerrados que todavía tienen pedidos, del más nuevo al más viejo. Quien la use tiene que haber llamado antes a requireAdmin.
export async function buffetsCerrados() {
  const dias = await db.buffetDay.findMany({ where: { open: null, orders: { some: { cancelledAt: null } } }, orderBy: { openedAt: "desc" }, take: 30, include: { orders: { orderBy: { number: "asc" }, include: { lines: true } } } });
  return dias.map(d => ({ id: d.id, titulo: parte(d.openedAt, { weekday: "long", day: "numeric", month: "long" }), pedidos: d.orders.map(comoPedido) }));
}

// El buffet abierto, listo para mostrar, o null. Quien la use tiene que haber comprobado antes quién atiende (ver lib/buffet-acceso).
export async function buffetAbierto(): Promise<Dia | null> {
  // Todo en una misma foto de la base: nunca un pedido nuevo con renglones viejos, y la versión corresponde justo a lo que se lee.
  const d = await db.$transaction(tx => tx.buffetDay.findUnique({ where: { open: true }, include: { items: { orderBy: { position: "asc" } }, orders: { orderBy: { number: "asc" }, include: { lines: { orderBy: { item: { position: "asc" } } } } } } }), { isolationLevel: "RepeatableRead" });
  return d && {
    rev: d.rev, id: d.id, titulo: parte(d.openedAt, { weekday: "long", day: "numeric" }), viejo: quedoAbierto(d.openedAt),
    items: d.items.map(({ id, name, price, available, stock }) => ({ id, name, price, available, stock })),
    pedidos: d.orders.map(comoPedido),
  };
}
