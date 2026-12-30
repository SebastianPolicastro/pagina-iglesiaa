// Lo que falta preparar en el buffet. Nunca se guarda un total: siempre se suma desde los pedidos activos, así no puede desfasarse.
import { z } from "zod";

/** @typedef {{ itemId: string; name: string; quantity: number; delivered: number; started: number; ready: number }} Renglon */
/** @typedef {{ id: string; number: number; entregado: boolean; anulado: boolean; lines: Renglon[] }} Pedido */
/** @typedef {{ started: number; ready: number }} Paso */
/** @typedef {{ orderId: string; itemId: string; quantity: number; antes: Paso; ahora: Paso }} Cambio */

const id = z.string().regex(/^[\w-]{1,64}$/), n = z.number().int().min(0).max(99);
const paso = z.object({ started: n, ready: n });
export const cocinaSchema = z.array(z.object({ orderId: id, itemId: id, quantity: n, antes: paso, ahora: paso })
  .refine((c) => c.ahora.ready <= c.ahora.started && c.ahora.started <= c.quantity)).min(1).max(500)
  .refine((cs) => new Set(cs.map((c) => `${c.orderId} ${c.itemId}`)).size === cs.length);

/**
 * En qué anda cada unidad de un renglón. Las tres partes siempre suman la cantidad pedida.
 * Lo entregado cuenta como listo aunque nadie lo haya marcado en la cocina.
 * @param {{ entregado: boolean }} p @param {Renglon} l
 */
export function unidades(p, l) {
  const entregadas = p.entregado ? l.quantity : l.delivered, listas = Math.max(l.ready, entregadas);
  return { pendientes: l.quantity - listas, paraEntregar: listas - entregadas, entregadas };
}

/** Todo lo que pidió está listo y falta dárselo. Sale de los renglones: no se guarda aparte, para que nunca se contradigan. @param {Pedido} p */
export const estaListo = (p) => !p.anulado && !p.entregado && p.lines.every((l) => !unidades(p, l).pendientes);

/**
 * Cuántas unidades faltan de cada alimento y en qué pedidos están. Primero lo que más falta; si empatan, lo que se pidió antes.
 * @template {Pedido} P @param {P[]} pedidos
 */
export function porPreparar(pedidos) {
  /** @type {Map<string, { itemId: string; name: string; pendientes: number; en: { pedido: P; renglon: P["lines"][number]; pendientes: number }[] }>} */
  const total = new Map();
  for (const pedido of [...pedidos].sort((a, b) => a.number - b.number)) {
    if (pedido.anulado || pedido.entregado) continue;
    for (const renglon of pedido.lines) {
      const { pendientes } = unidades(pedido, renglon);
      if (!pendientes) continue;
      const t = total.get(renglon.itemId) ?? { itemId: renglon.itemId, name: renglon.name, pendientes: 0, en: [] };
      t.pendientes += pendientes; t.en.push({ pedido, renglon, pendientes });
      total.set(renglon.itemId, t);
    }
  }
  return [...total.values()].sort((a, b) => b.pendientes - a.pendientes || a.en[0].pedido.number - b.en[0].pedido.number);
}

/**
 * Lo que hay que guardar al tocar un botón de la cocina. Lleva lo que se veía (`antes`): si ya cambió, el servidor no lo pisa.
 * La base también guarda las empezadas (`started`), que la pantalla ya no usa: van siempre igual que las listas.
 * @param {Pedido} p @param {Renglon} l @param {boolean} listo @returns {Cambio}
 */
export function cambioDe(p, l, listo) {
  const n = listo ? l.quantity : unidades(p, l).entregadas;
  return { orderId: p.id, itemId: l.itemId, quantity: l.quantity, antes: { started: l.started, ready: l.ready }, ahora: { started: n, ready: n } };
}
/** @param {Cambio[]} cambios */
export const alReves = (cambios) => cambios.map((c) => ({ ...c, antes: c.ahora, ahora: c.antes }));

/** Aplica los cambios a los pedidos que se ven, para mostrarlos al instante. @template {Pedido} P @param {P[]} pedidos @param {Cambio[]} cambios @returns {P[]} */
export const aplicar = (pedidos, cambios) => pedidos.map((p) => {
  const mios = cambios.filter((c) => c.orderId === p.id);
  return mios.length ? { ...p, lines: p.lines.map((l) => ({ ...l, ...mios.find((c) => c.itemId === l.itemId)?.ahora })) } : p;
});
