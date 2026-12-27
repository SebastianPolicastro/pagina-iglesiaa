// Lo que falta preparar en el buffet. Nunca se guarda un total: siempre se suma desde los pedidos activos, así no puede desfasarse.
import { z } from "zod";

/** @typedef {{ itemId: string; name: string; quantity: number; delivered: number; started: number; ready: number }} Renglon */
/** @typedef {{ id: string; number: number; entregado: boolean; anulado: boolean; lines: Renglon[] }} Pedido */
/** @typedef {{ started: number; ready: number }} Paso */
/** @typedef {{ orderId: string; itemId: string; quantity: number; antes: Paso; ahora: Paso }} Cambio */

export const LUGARES = /** @type {const} */ ([["cocina", "Cocina"], ["bebidas", "Bebidas"]]);

const id = z.string().regex(/^[\w-]{1,64}$/), n = z.number().int().min(0).max(99);
const paso = z.object({ started: n, ready: n });
export const cocinaSchema = z.array(z.object({ orderId: id, itemId: id, quantity: n, antes: paso, ahora: paso })
  .refine((c) => c.ahora.ready <= c.ahora.started && c.ahora.started <= c.quantity)).min(1).max(500)
  .refine((cs) => new Set(cs.map((c) => `${c.orderId} ${c.itemId}`)).size === cs.length);

/**
 * En qué anda cada unidad de un renglón. Las cuatro partes siempre suman la cantidad pedida.
 * Lo entregado cuenta como listo aunque nadie lo haya marcado en la cocina.
 * @param {{ entregado: boolean }} p @param {Renglon} l
 */
export function unidades(p, l) {
  const entregadas = p.entregado ? l.quantity : l.delivered, listas = Math.max(l.ready, entregadas), empezadas = Math.max(l.started, listas);
  return { sinEmpezar: l.quantity - empezadas, enPreparacion: empezadas - listas, paraEntregar: listas - entregadas, entregadas, pendientes: l.quantity - listas };
}

/** El estado de un pedido sale de sus renglones: no se guarda aparte, para que nunca se contradigan. @param {Pedido} p */
export function estadoDe(p) {
  if (p.anulado) return "cancelado";
  if (p.entregado) return "entregado";
  const us = p.lines.map((l) => unidades(p, l));
  if (us.every((u) => !u.pendientes)) return "listo";
  return us.some((u) => u.enPreparacion || u.paraEntregar) ? "en preparación" : "pendiente";
}

/**
 * Cuántas unidades faltan de cada alimento y en qué pedidos están. Primero lo que más falta; si empatan, lo que se pidió antes.
 * @template {Pedido} P @param {P[]} pedidos @param {(itemId: string) => boolean} [incluye]
 */
export function porPreparar(pedidos, incluye = () => true) {
  /** @type {Map<string, { itemId: string; name: string; pendientes: number; sinEmpezar: number; enPreparacion: number; en: { pedido: P; renglon: P["lines"][number]; u: ReturnType<typeof unidades> }[] }>} */
  const total = new Map();
  for (const pedido of [...pedidos].sort((a, b) => a.number - b.number)) {
    if (pedido.anulado || pedido.entregado) continue;
    for (const renglon of pedido.lines) {
      const u = unidades(pedido, renglon);
      if (!u.pendientes || !incluye(renglon.itemId)) continue;
      const t = total.get(renglon.itemId) ?? { itemId: renglon.itemId, name: renglon.name, pendientes: 0, sinEmpezar: 0, enPreparacion: 0, en: [] };
      t.pendientes += u.pendientes; t.sinEmpezar += u.sinEmpezar; t.enPreparacion += u.enPreparacion; t.en.push({ pedido, renglon, u });
      total.set(renglon.itemId, t);
    }
  }
  return [...total.values()].sort((a, b) => b.pendientes - a.pendientes || a.en[0].pedido.number - b.en[0].pedido.number);
}

/**
 * Lo que hay que guardar al tocar un botón de la cocina. Lleva lo que se veía (`antes`): si ya cambió, el servidor no lo pisa.
 * @param {Pedido} p @param {Renglon} l @param {"empezar" | "una" | "listo" | "volver"} que @returns {Cambio}
 */
export function cambioDe(p, l, que) {
  const u = unidades(p, l), listas = l.quantity - u.pendientes, una = Math.min(l.quantity, listas + 1);
  const ahora = que === "empezar" ? { started: l.quantity, ready: listas } : que === "una" ? { started: Math.max(l.quantity - u.sinEmpezar, una), ready: una }
    : que === "listo" ? { started: l.quantity, ready: l.quantity } : { started: l.quantity - u.sinEmpezar, ready: u.entregadas };
  return { orderId: p.id, itemId: l.itemId, quantity: l.quantity, antes: { started: l.started, ready: l.ready }, ahora };
}
/** @param {Cambio[]} cambios */
export const alReves = (cambios) => cambios.map((c) => ({ ...c, antes: c.ahora, ahora: c.antes }));

/** Aplica los cambios a los pedidos que se ven, para mostrarlos al instante. @template {Pedido} P @param {P[]} pedidos @param {Cambio[]} cambios @returns {P[]} */
export const aplicar = (pedidos, cambios) => pedidos.map((p) => {
  const mios = cambios.filter((c) => c.orderId === p.id);
  return mios.length ? { ...p, lines: p.lines.map((l) => ({ ...l, ...mios.find((c) => c.itemId === l.itemId)?.ahora })) } : p;
});
