"use server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { login } from "@/lib/auth";
import { buffetDelCodigo, quienAtiende } from "@/lib/buffet-acceso";
import { alimentoSchema, desdeCuandoReabrir, llano, mismosRenglones, pagoAlReintentar, pagoSchema, pedidoSchema, totalDe } from "@/lib/buffet.mjs";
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
// `atender` es para todo el que atiende. `administrar`, solo para Gestión: abrir, cerrar, y poner comidas y precios.
const refrescar = () => { revalidatePath("/admin/buffet"); revalidatePath("/buffet"); };
async function hacer(soloGestion: boolean, accion: (actorId: string) => Promise<unknown>): Promise<Resultado> {
  const quien = await quienAtiende();
  if (!quien) return { error: "Se cerró tu sesión. Volvé a entrar en otra pestaña y probá de nuevo acá." };
  if (soloGestion && !quien.admin) return { error: "Eso lo puede hacer solo quien está a cargo del buffet." };
  try { await accion(quien.id); }
  catch (e) {
    if (!(e instanceof Motivo)) { console.error("Falló una acción del buffet", e); return { error: "No se pudo guardar. Probá de nuevo." }; }
    refrescar();
    return { error: e.message };
  }
  refrescar();
  return {};
}
const atender = (accion: (actorId: string) => Promise<unknown>) => hacer(false, accion);
const administrar = (accion: (actorId: string) => Promise<unknown>) => hacer(true, accion);
const validar = (...ids: string[]) => { if (!ids.every(id => typeof id === "string" && ID.test(id))) throw new Motivo(NO_ESTA); };

export async function abrirBuffet(copiarMenu: boolean) {
  return administrar(async actorId => {
    const anterior = copiarMenu ? await db.buffetDay.findFirst({ where: { items: { some: {} } }, orderBy: { openedAt: "desc" }, select: { items: { orderBy: { position: "asc" }, select: { name: true, price: true, stock: true } } } }) : null;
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
  return administrar(async actorId => {
    validar(id);
    await db.$transaction(async tx => {
      const { count } = await tx.buffetDay.updateMany({ where: { id, open: true }, data: { open: null, closedAt: new Date() } });
      if (count) await anotar(tx, actorId, "close", "buffet", id);
    });
  });
}
export async function reabrirBuffet(id: string) {
  return administrar(async actorId => {
    validar(id);
    try {
      await db.$transaction(async tx => {
        const { count } = await tx.buffetDay.updateMany({ where: { id, open: null, closedAt: { gt: desdeCuandoReabrir() } }, data: { open: true, closedAt: null } });
        if (!count) throw new Motivo(NO_ESTA);
        await anotar(tx, actorId, "reopen", "buffet", id);
      });
    } catch (e) { if (codigo(e) === "P2002") throw new Motivo("Hay otro buffet abierto. Cerralo primero."); throw e; }
  });
}
// Borra para siempre los buffets cerrados hasta ese momento, con sus pedidos y pagos. El abierto no se toca.
// Del último queda solo la lista de comidas, que es la que se copia al abrir el próximo.
export async function eliminarBuffets(hasta: number) {
  return administrar(async actorId => {
    if (!Number.isSafeInteger(hasta) || Number.isNaN(new Date(hasta).getTime())) throw new Motivo(NO_ESTA);
    await db.$transaction(async tx => {
      // Primero los traba: si alguien reabre uno justo ahora, o se reabre entero o se borra entero.
      const dias = (await tx.buffetDay.updateManyAndReturn({ where: { open: null, closedAt: { lte: new Date(hasta) } }, data: { rev: { increment: 1 } }, select: { id: true } })).map(d => d.id);
      const ultimo = await tx.buffetDay.findFirst({ where: { items: { some: {} } }, orderBy: { openedAt: "desc" }, select: { id: true } });
      const sobran = dias.filter(id => id !== ultimo?.id);
      const { count } = await tx.buffetOrder.deleteMany({ where: { dayId: { in: dias } } });
      await tx.buffetItem.deleteMany({ where: { dayId: { in: sobran } } });
      await tx.buffetDay.deleteMany({ where: { id: { in: sobran } } });
      if (count) await anotar(tx, actorId, "delete", "buffets", dias[0]);
    });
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
// Cuántas unidades de cada comida llevan los pedidos activos, sin contar el pedido que se está guardando.
// Se llama siempre después de trabar el día: nadie puede pedir la última en el medio.
const yaPedidas = async (tx: Tx, itemIds: string[], menos?: string) => new Map((await tx.buffetLine.groupBy({ by: ["itemId"], where: { itemId: { in: itemIds }, order: { cancelledAt: null, ...(menos ? { id: { not: menos } } : {}) } }, _sum: { quantity: true } })).map(g => [g.itemId, g._sum.quantity ?? 0]));
// Sin `id` agrega un alimento; con `id` lo cambia. Los pedidos ya tomados conservan su precio.
export async function guardarAlimento(dayId: string, id: string | null, name: string, price: string, stock: string) {
  return administrar(async () => {
    validar(dayId, ...(id ? [id] : []));
    const r = alimentoSchema.safeParse({ name, price, stock });
    if (!r.success) throw new Motivo(r.error.issues.every(i => i.path[0] === "stock") ? "El stock va en números. Por ejemplo, 20. Vacío es sin límite." : "Escribí el nombre y el precio en pesos, sin centavos. Por ejemplo, 3500.");
    await db.$transaction(async tx => {
      await trabar(tx, dayId);
      const repetido = (await tx.buffetItem.findMany({ where: { dayId }, select: { id: true, name: true } })).find(i => i.id !== id && llano(i.name) === llano(r.data.name));
      if (repetido) throw new Motivo(`${repetido.name} ya está en la lista. Si cambió el precio, tocá Editar.`);
      const van = id && r.data.stock !== null ? (await yaPedidas(tx, [id])).get(id) ?? 0 : 0;
      if (r.data.stock !== null && r.data.stock < van) throw new Motivo(`Ya se pidieron ${van} de ${r.data.name}. El stock tiene que incluirlas: poné ${van} o más.`);
      if (!id) await tx.buffetItem.create({ data: { ...r.data, dayId } });
      else if (!(await tx.buffetItem.updateMany({ where: { id, dayId }, data: r.data })).count) throw new Motivo(NO_ESTA);
    });
  });
}
export async function marcarDisponible(dayId: string, id: string, available: boolean) {
  return atender(async () => {
    validar(dayId, id);
    await db.$transaction(async tx => { await trabar(tx, dayId); await tx.buffetItem.updateMany({ where: { id, dayId }, data: { available: available === true } }); });
  });
}
export async function quitarAlimento(dayId: string, id: string) {
  return administrar(async () => {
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
  return atender(async () => {
    const r = pedidoSchema.safeParse(datos);
    if (!r.success) throw new Motivo("Poné un nombre y elegí al menos un alimento.");
    const { id, dayId, name, note, pago, lines, antes: visto } = r.data;
    await db.$transaction(async tx => {
      await trabar(tx, dayId);   // también ordena los números y evita que se cierre en el medio
      const previo = await tx.buffetOrder.findUnique({ where: { id }, include: { lines: true } });
      if (previo && (previo.dayId !== dayId || previo.cancelledAt)) throw new Motivo("Ese pedido fue eliminado. Recuperalo antes de cambiarlo.");
      if (previo && visto && !mismosRenglones(previo.lines, visto)) throw new Motivo("Otra persona cambió este pedido recién. Tocá Cancelar y volvé a abrirlo para no pisar lo que cargó.");
      const menu = new Map((await tx.buffetItem.findMany({ where: { dayId, id: { in: lines.map(l => l.itemId) } } })).map(i => [i.id, i]));
      const otros = await yaPedidas(tx, lines.map(l => l.itemId), id);
      const renglones = lines.map(({ itemId, quantity, note }) => {
        const item = menu.get(itemId), antes = previo?.lines.find(l => l.itemId === itemId);
        if (!item) throw new Motivo("Uno de los alimentos ya no está en la lista. Revisá el pedido.");
        if (!item.available && quantity > (antes?.quantity ?? 0)) throw new Motivo(`Se terminó: ${item.name}. Sacalo del pedido.`);
        const tenia = antes?.quantity ?? 0, quedan = item.stock === null ? Infinity : item.stock - (otros.get(itemId) ?? 0) - tenia;
        if (quantity - tenia > Math.max(0, quedan)) throw new Motivo(quedan > 0 ? `No alcanza: ${quedan === 1 ? "queda 1" : `quedan ${quedan}`} de ${item.name}${tenia ? " para sumar" : ""}. Bajá la cantidad.` : `Se terminó: ${item.name}. ${tenia ? "No se puede sumar más." : "Sacalo del pedido."}`);
        // Lo que ya estaba pedido conserva el precio que se le dijo a la persona.
        // Si ya se le había entregado, eso no se vuelve a llevar: queda pendiente solo lo que se sumó.
        const delivered = Math.min(quantity, previo?.deliveredAt ? antes?.quantity ?? 0 : antes?.delivered ?? 0);
        // Lo que la cocina ya hizo se conserva: si se suman unidades, falta preparar solo la diferencia.
        const ready = Math.min(quantity, antes?.ready ?? 0), started = Math.min(quantity, antes?.started ?? 0);
        return { itemId, quantity, note, delivered, started, ready, name: antes?.name ?? item.name, price: antes?.price ?? item.price };
      });
      const total = totalDe(renglones);
      if (previo) {
        const entregado = renglones.every(l => l.delivered === l.quantity);
        // Si sigue entregado, se guarda lo que había antes de entregarlo: al deshacer la entrega, vuelve a faltar.
        if (entregado && previo.deliveredAt) for (const l of renglones) l.delivered = Math.min(l.quantity, previo.lines.find(x => x.itemId === l.itemId)?.delivered ?? 0);
        // Sin `visto` es un pedido nuevo que se reintenta: el primer envío llegó, pero la respuesta se perdió.
        const cobrado = visto ? {} : pagoAlReintentar(previo, pago, total);
        await tx.buffetLine.deleteMany({ where: { orderId: id } });
        await tx.buffetOrder.update({ where: { id }, data: { name, note, total, ...cobrado, deliveredAt: entregado ? previo.deliveredAt ?? new Date() : null, lines: { createMany: { data: renglones } } } });
      } else {
        const { lastNumber } = await tx.buffetDay.update({ where: { id: dayId }, data: { lastNumber: { increment: 1 } } });
        await tx.buffetOrder.create({ data: { id, dayId, number: lastNumber, name, note, total, paidCash: pago === "efectivo" ? total : 0, paidTransfer: pago === "transferencia" ? total : 0, lines: { createMany: { data: renglones } } } });
      }
    });
  });
}
export async function marcarEntregado(id: string, entregado: boolean) {
  return atender(async () => {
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
  return atender(async () => {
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
  return atender(async actorId => {
    const r = pagoSchema.safeParse(datos);
    if (!r.success) throw new Motivo(NO_ESTA);
    const { id, total, antes, ahora } = r.data;
    await db.$transaction(async tx => {
      await trabarPedido(tx, id);
      const { count } = await tx.buffetOrder.updateMany({ where: { id, total, ...antes, cancelledAt: null }, data: ahora });
      if (!count) throw new Motivo("Otra persona cambió este pedido recién. Fijate cómo quedó.");
      // Si baja lo cobrado (se devolvió plata o se quitó un pago), queda en el registro quién y cuándo.
      if (ahora.paidCash + ahora.paidTransfer < antes.paidCash + antes.paidTransfer) await anotar(tx, actorId, "refund", "pedido", id);
    });
  });
}
export async function anularPedido(id: string, anular: boolean) {
  return atender(async actorId => {
    validar(id);
    await db.$transaction(async tx => {
      await trabarPedido(tx, id);
      if (!anular) {
        // Al eliminarlo, sus unidades quedaron libres: si otra persona ya las pidió, no se puede recuperar.
        const suyas = await tx.buffetLine.findMany({ where: { orderId: id, item: { stock: { not: null } } }, select: { itemId: true, quantity: true, item: { select: { name: true, stock: true } } } });
        const otros = await yaPedidas(tx, suyas.map(l => l.itemId), id);
        const falta = suyas.find(l => l.quantity > l.item.stock! - (otros.get(l.itemId) ?? 0));
        if (falta) throw new Motivo(`No se puede recuperar: ya no alcanza ${falta.item.name}.`);
      }
      const { count } = await tx.buffetOrder.updateMany({ where: { id, cancelledAt: anular ? null : { not: null } }, data: { cancelledAt: anular ? new Date() : null } });
      if (count) await anotar(tx, actorId, anular ? "cancel" : "restore", "pedido", id);
    });
  });
}

// Entra como ayudante con el código que muestra quien está a cargo. No hay nada que adivinar: el código lleva una firma del sitio.
export async function entrarComoAyudante(codigo: unknown): Promise<Resultado> {
  const dayId = await buffetDelCodigo(codigo);
  if (!dayId) return { error: "Este código ya no sirve. Pedile uno nuevo a quien está a cargo del buffet." };
  await login(dayId, "buffet");
  return {};
}
