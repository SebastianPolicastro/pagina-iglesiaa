"use server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { adminActual } from "@/lib/auth";
import { alimentoSchema, llano, mismosRenglones, pagoSchema, pedidoSchema, totalDe } from "@/lib/buffet.mjs";
import { cocinaSchema } from "@/lib/cocina.mjs";

export type Resultado = { error?: string };
type Tx = Prisma.TransactionClient;
const ID = /^[\w-]{1,64}$/;
const CERRADO = "Este buffet ya está cerrado. Actualizá la página para ver cómo quedó.";
const NO_ESTA = "Eso ya no existe. Actualizá la página.";
// Un motivo que la persona puede entender y resolver. Todo lo demás sigue como error inesperado.
class Motivo extends Error {}
const codigo = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError ? e.code : "";
const anotar = (tx: Tx, actorId: string, action: string, entity: string, entityId: string) => tx.auditLog.create({ data: { actorId, action, entity, entityId } });

// Las acciones devuelven el error en lugar de cambiar de página: así no se pierde un pedido a medio cargar.
async function hacer(accion: (actorId: string) => Promise<unknown>): Promise<Resultado> {
  const actorId = await adminActual();
  if (!actorId) return { error: "Se cerró tu sesión. Ingresá a Gestión en otra pestaña y volvé a intentar acá." };
  try { await accion(actorId); }
  catch (e) {
    if (!(e instanceof Motivo)) { console.error("Falló una acción del buffet", e); return { error: "No se pudo guardar. Probá de nuevo." }; }
    revalidatePath("/admin/buffet");
    return { error: e.message };
  }
  revalidatePath("/admin/buffet");
  return {};
}
const validar = (...ids: string[]) => { if (!ids.every(id => typeof id === "string" && ID.test(id))) throw new Motivo(NO_ESTA); };

export async function abrirBuffet(copiarMenu: boolean) {
  return hacer(async actorId => {
    const anterior = copiarMenu ? await db.buffetDay.findFirst({ where: { items: { some: {} } }, orderBy: { openedAt: "desc" }, select: { items: { orderBy: { position: "asc" }, select: { name: true, price: true, station: true } } } }) : null;
    try {
      await db.$transaction(async tx => {
        const { id } = await tx.buffetDay.create({ data: { open: true } });
        if (anterior) await tx.buffetItem.createMany({ data: anterior.items.map(i => ({ ...i, dayId: id })) });
        await anotar(tx, actorId, "open", "buffet", id);
      });
    } catch (e) { if (codigo(e) !== "P2002") throw e; }   // otra persona lo abrió recién: se usa ese
  });
}
export async function cerrarBuffet(id: string) {
  return hacer(async actorId => {
    validar(id);
    await db.$transaction(async tx => {
      const { count } = await tx.buffetDay.updateMany({ where: { id, open: true }, data: { open: null, closedAt: new Date() } });
      if (count) await anotar(tx, actorId, "close", "buffet", id);
    });
  });
}
export async function reabrirBuffet(id: string) {
  return hacer(async actorId => {
    validar(id);
    try {
      await db.$transaction(async tx => {
        const { count } = await tx.buffetDay.updateMany({ where: { id, open: null }, data: { open: true, closedAt: null } });
        if (count) await anotar(tx, actorId, "reopen", "buffet", id);
      });
    } catch (e) { if (codigo(e) === "P2002") throw new Motivo("Hay otro buffet abierto. Cerralo primero."); throw e; }
  });
}

// Todo cambio del día empieza por acá: traba el día, controla que siga abierto y sube la versión. Así los cambios pasan de a uno,
// nadie calcula sobre datos viejos, y la versión y lo que cambió se guardan juntos o no se guardan.
const trabar = async (tx: Tx, dayId: string) => { if (!(await tx.buffetDay.updateMany({ where: { id: dayId, open: true }, data: { rev: { increment: 1 } } })).count) throw new Motivo(CERRADO); };
const trabarPedido = async (tx: Tx, id: string) => {
  const pedido = await tx.buffetOrder.findUnique({ where: { id }, select: { dayId: true } });
  if (!pedido) throw new Motivo(NO_ESTA);
  await trabar(tx, pedido.dayId);
};
// Sin `id` agrega un alimento; con `id` lo cambia. Los pedidos ya tomados conservan su precio.
export async function guardarAlimento(dayId: string, id: string | null, name: string, price: string, station: string) {
  return hacer(async () => {
    validar(dayId, ...(id ? [id] : []));
    const r = alimentoSchema.safeParse({ name, price, station });
    if (!r.success) throw new Motivo("Escribí el nombre y el precio en pesos, sin centavos. Por ejemplo, 3500.");
    await db.$transaction(async tx => {
      await trabar(tx, dayId);
      const repetido = (await tx.buffetItem.findMany({ where: { dayId }, select: { id: true, name: true } })).find(i => i.id !== id && llano(i.name) === llano(r.data.name));
      if (repetido) throw new Motivo(`${repetido.name} ya está en la lista. Si cambió el precio, tocá Editar.`);
      if (!id) await tx.buffetItem.create({ data: { ...r.data, dayId } });
      else if (!(await tx.buffetItem.updateMany({ where: { id, dayId }, data: r.data })).count) throw new Motivo(NO_ESTA);
    });
  });
}
export async function marcarDisponible(dayId: string, id: string, available: boolean) {
  return hacer(async () => {
    validar(dayId, id);
    await db.$transaction(async tx => { await trabar(tx, dayId); await tx.buffetItem.updateMany({ where: { id, dayId }, data: { available: available === true } }); });
  });
}
export async function quitarAlimento(dayId: string, id: string) {
  return hacer(async () => {
    validar(dayId, id);
    await db.$transaction(async tx => {
      await trabar(tx, dayId);   // así nadie lo pide justo mientras se quita
      if (await tx.buffetLine.count({ where: { itemId: id } })) throw new Motivo("Ya está en algún pedido, así que no se puede quitar. Marcá que se terminó.");
      await tx.buffetItem.deleteMany({ where: { id, dayId } });
    });
  });
}

// Crea el pedido, o lo cambia si ya existe. El código lo arma el teléfono: si la señal se corta y se reintenta, no queda duplicado.
export async function guardarPedido(datos: unknown) {
  return hacer(async () => {
    const r = pedidoSchema.safeParse(datos);
    if (!r.success) throw new Motivo("Poné un nombre y elegí al menos un alimento.");
    const { id, dayId, name, note, pago, lines, antes: visto } = r.data;
    await db.$transaction(async tx => {
      await trabar(tx, dayId);   // también ordena los números y evita que se cierre en el medio
      const previo = await tx.buffetOrder.findUnique({ where: { id }, include: { lines: true } });
      if (previo && (previo.dayId !== dayId || previo.cancelledAt)) throw new Motivo("Ese pedido fue eliminado. Recuperalo antes de cambiarlo.");
      if (previo && visto && !mismosRenglones(previo.lines, visto)) throw new Motivo("Otra persona cambió este pedido recién. Tocá Cancelar y volvé a abrirlo para no pisar lo que cargó.");
      const menu = new Map((await tx.buffetItem.findMany({ where: { dayId, id: { in: lines.map(l => l.itemId) } } })).map(i => [i.id, i]));
      const renglones = lines.map(({ itemId, quantity }) => {
        const item = menu.get(itemId), antes = previo?.lines.find(l => l.itemId === itemId);
        if (!item) throw new Motivo("Uno de los alimentos ya no está en la lista. Revisá el pedido.");
        if (!item.available && quantity > (antes?.quantity ?? 0)) throw new Motivo(`Se terminó: ${item.name}. Sacalo del pedido.`);
        // Lo que ya estaba pedido conserva el precio que se le dijo a la persona.
        // Si ya se le había entregado, eso no se vuelve a llevar: queda pendiente solo lo que se sumó.
        const delivered = Math.min(quantity, previo?.deliveredAt ? antes?.quantity ?? 0 : antes?.delivered ?? 0);
        // Lo que la cocina ya hizo se conserva: si se suman unidades, falta preparar solo la diferencia.
        const ready = Math.min(quantity, antes?.ready ?? 0), started = Math.min(quantity, antes?.started ?? 0);
        return { itemId, quantity, delivered, started, ready, name: antes?.name ?? item.name, price: antes?.price ?? item.price };
      });
      const total = totalDe(renglones);
      if (previo) {
        const entregado = renglones.every(l => l.delivered === l.quantity);
        // Si sigue entregado, se guarda lo que había antes de entregarlo: al deshacer la entrega, vuelve a faltar.
        if (entregado && previo.deliveredAt) for (const l of renglones) l.delivered = Math.min(l.quantity, previo.lines.find(x => x.itemId === l.itemId)?.delivered ?? 0);
        await tx.buffetLine.deleteMany({ where: { orderId: id } });
        await tx.buffetOrder.update({ where: { id }, data: { name, note, total, deliveredAt: entregado ? previo.deliveredAt ?? new Date() : null, lines: { createMany: { data: renglones } } } });
      } else {
        const { lastNumber } = await tx.buffetDay.update({ where: { id: dayId }, data: { lastNumber: { increment: 1 } } });
        await tx.buffetOrder.create({ data: { id, dayId, number: lastNumber, name, note, total, paidCash: pago === "efectivo" ? total : 0, paidTransfer: pago === "transferencia" ? total : 0, lines: { createMany: { data: renglones } } } });
      }
    });
  });
}
export async function marcarEntregado(id: string, entregado: boolean) {
  return hacer(async () => {
    validar(id);
    await db.$transaction(async tx => {
      await trabarPedido(tx, id);
      const { count } = await tx.buffetOrder.updateMany({ where: { id, cancelledAt: null }, data: { deliveredAt: entregado === true ? new Date() : null } });
      if (!count) throw new Motivo("Ese pedido fue eliminado.");
    });
  });
}
// Un renglón, un pedido entero o todas las hamburguesas: es la misma acción, y se guarda todo o nada.
// Solo cambia lo que sigue como se veía en la pantalla. Si dos personas tocan lo mismo a la vez, la segunda no lo cuenta de nuevo.
export async function marcarCocina(dayId: string, cambios: unknown) {
  return hacer(async () => {
    validar(dayId);
    const r = cocinaSchema.safeParse(cambios);
    if (!r.success) throw new Motivo(NO_ESTA);
    await db.$transaction(async tx => {
      await trabar(tx, dayId);
      const renglones = await tx.buffetLine.findMany({ where: { orderId: { in: r.data.map(c => c.orderId) }, order: { dayId, cancelledAt: null, deliveredAt: null } }, select: { orderId: true, itemId: true, quantity: true, started: true, ready: true } });
      const actual = new Map(renglones.map(l => [`${l.orderId} ${l.itemId}`, l]));
      for (const { orderId, itemId, quantity, antes, ahora } of r.data) {
        const l = actual.get(`${orderId} ${itemId}`), es = (x: { started: number; ready: number }) => l?.quantity === quantity && l.started === x.started && l.ready === x.ready;
        if (es(ahora)) continue;   // ya estaba así: un reintento, u otra persona que tocó lo mismo
        if (!es(antes)) throw new Motivo("Otra persona cambió ese pedido recién. Fijate cómo quedó.");
        await tx.buffetLine.update({ where: { orderId_itemId: { orderId, itemId } }, data: ahora });
      }
    });
  });
}
// Solo cambia el pago si nadie lo tocó desde que se mostró: dos personas cobrando a la vez no lo cuentan dos veces.
export async function marcarPago(datos: unknown) {
  return hacer(async () => {
    const r = pagoSchema.safeParse(datos);
    if (!r.success) throw new Motivo(NO_ESTA);
    const { id, total, antes, ahora } = r.data;
    await db.$transaction(async tx => {
      await trabarPedido(tx, id);
      const { count } = await tx.buffetOrder.updateMany({ where: { id, total, ...antes, cancelledAt: null }, data: ahora });
      if (!count) throw new Motivo("Otra persona cambió este pedido recién. Fijate cómo quedó.");
    });
  });
}
export async function anularPedido(id: string, anular: boolean) {
  return hacer(async actorId => {
    validar(id);
    await db.$transaction(async tx => {
      await trabarPedido(tx, id);
      const { count } = await tx.buffetOrder.updateMany({ where: { id, cancelledAt: anular ? null : { not: null } }, data: { cancelledAt: anular ? new Date() : null } });
      if (count) await anotar(tx, actorId, anular ? "cancel" : "restore", "pedido", id);
    });
  });
}
