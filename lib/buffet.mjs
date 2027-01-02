// Reglas del buffet que comparten la pantalla y el servidor. Los precios van en pesos enteros.
import { z } from "zod";

/** @typedef {{ itemId: string; name: string; price: number; quantity: number; delivered: number }} Renglon */
/** @typedef {{ total: number; paidCash: number; paidTransfer: number; entregado: boolean; anulado: boolean; lines: Renglon[] }} Cuenta */

export const MAX_CANTIDAD = 99;
/** El stock de una comida especial, para ponerlo de un toque. */
export const ESPECIAL = "20";
// Se mide en horas y no por fecha: un buffet que pasa la medianoche sigue siendo el mismo.
const HORA = 3_600_000;
/** Quedó abierto de otro día. @param {Date} abierto */
export const quedoAbierto = (abierto, ahora = Date.now()) => ahora - abierto.getTime() > 16 * HORA;
/** Desde cuándo tiene que haberse cerrado para poder reabrirlo, por si fue sin querer. */
export const desdeCuandoReabrir = (ahora = Date.now()) => new Date(ahora - 12 * HORA);
const nombre = z.string().trim().min(1).max(80);
const id = z.string().regex(/^[\w-]{1,64}$/);
const nota = z.string().trim().max(200);
const monto = z.number().int().min(-100_000_000).max(100_000_000);

// "3500", "3.500" y "$ 3.500" valen lo mismo. "3.50" o "3500,50" se rechazan: es mejor preguntar que cobrar mal.
export const precioSchema = z.string().transform((v) => v.replace(/[\s$]/g, "")).pipe(z.string().regex(/^(\d{1,7}|\d{1,3}(\.\d{3}){1,2})$/))
  .transform((v) => Number(v.replaceAll(".", ""))).pipe(z.number().max(9_999_999));
// Vacío es sin límite.
export const stockSchema = z.string().trim().regex(/^\d{0,4}$/).transform((v) => v === "" ? null : Number(v));
export const alimentoSchema = z.object({ name: nombre, price: precioSchema, stock: stockSchema });
export const pedidoSchema = z.object({
  id, dayId: id, name: nombre, note: nota,
  pago: z.enum(["", "efectivo", "transferencia"]),
  lines: z.array(z.object({ itemId: id, quantity: z.number().int().min(1).max(MAX_CANTIDAD), note: nota.default("") })).min(1).max(100)
    .refine((lines) => new Set(lines.map((l) => l.itemId)).size === lines.length),
  // Al editar, lo que se veía al abrir el pedido: si otra persona lo cambió mientras tanto, no se pisa.
  antes: z.array(z.object({ itemId: id, quantity: z.number().int(), note: z.string().default("") })).max(100).optional(),
});
const pagado = z.object({ paidCash: monto, paidTransfer: monto });
export const pagoSchema = z.object({ id, total: monto, antes: pagado, ahora: pagado });

/** @param {number} n */
export const pesos = (n) => `${n < 0 ? "-" : ""}$${String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, ".")}`;
/** @param {{ price: number; quantity: number }[]} lines */
export const totalDe = (lines) => lines.reduce((suma, l) => suma + l.price * l.quantity, 0);
/** Lo que falta cobrar. Si es negativo, hay que devolver. @param {{ total: number; paidCash: number; paidTransfer: number }} p */
export const saldo = (p) => p.total - p.paidCash - p.paidTransfer;
/** Cuántas unidades de cada comida llevan los pedidos activos. @param {{ anulado: boolean; lines: { itemId: string; quantity: number }[] }[]} pedidos */
export const pedidas = (pedidos) => {
  /** @type {Map<string, number>} */
  const m = new Map();
  for (const p of pedidos) if (!p.anulado) for (const l of p.lines) m.set(l.itemId, (m.get(l.itemId) ?? 0) + l.quantity);
  return m;
};
/**
 * Agrega a cada comida lo que queda (null es sin límite) y si se puede pedir: se termina sola al llegar a 0.
 * @template {{ id: string; available: boolean; stock: number | null }} I @param {I[]} items @param {Parameters<typeof pedidas>[0]} pedidos
 */
export const conStock = (items, pedidos) => {
  const m = pedidas(pedidos);
  return items.map((i) => { const van = m.get(i.id) ?? 0, quedan = i.stock === null ? null : Math.max(0, i.stock - van); return { ...i, van, quedan, hay: i.available && quedan !== 0 }; });
};
/** Para comparar nombres sin que importen tildes, mayúsculas ni espacios. @param {string} t */
export const llano = (t) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().replace(/\s+/g, " ");
/** @param {{ itemId: string; quantity: number; note: string }[]} a @param {{ itemId: string; quantity: number; note: string }[]} b */
export const mismosRenglones = (a, b) => a.length === b.length && a.every((x) => b.some((y) => y.itemId === x.itemId && y.quantity === x.quantity && y.note === x.note));
/**
 * El número que se ve es el lugar en la lista, sin contar los eliminados: si se elimina el 1, el 2 pasa a ser el 1. Con deshacer, vuelve.
 * @template {{ anulado: boolean; number: number }} P @param {P[]} pedidos ordenados por llegada @returns {P[]}
 */
export const numerar = (pedidos) => { let n = 0; return pedidos.map((p) => p.anulado ? p : { ...p, number: ++n }); };
/**
 * Al reintentar un pedido nuevo que ya había llegado a guardarse, qué pago queda. Vale lo que la persona marcó ahora, salvo que
 * no haya marcado nada o que ya se haya cobrado en partes: eso lo cargó alguien desde la lista y no se toca.
 * @param {{ total: number; paidCash: number; paidTransfer: number }} previo @param {"" | "efectivo" | "transferencia"} pago @param {number} total
 */
export function pagoAlReintentar({ total: antes, paidCash, paidTransfer }, pago, total) {
  const entero = (paidCash === 0 && paidTransfer === 0) || (paidCash === antes && paidTransfer === 0) || (paidCash === 0 && paidTransfer === antes);
  return pago && entero ? { paidCash: pago === "efectivo" ? total : 0, paidTransfer: pago === "transferencia" ? total : 0 } : { paidCash, paidTransfer };
}
/** @param {Cuenta} p */
export const pendiente = (p) => !p.anulado && (!p.entregado || saldo(p) !== 0);

/** @param {Cuenta[]} pedidos */
export function resumen(pedidos) {
  const r = { pedidos: 0, vendido: 0, efectivo: 0, transferencia: 0, porCobrar: 0, aDevolver: 0 };
  /** @type {Map<string, { itemId: string; name: string; vendidos: number; importe: number }>} */
  const alimentos = new Map();
  for (const p of pedidos) {
    if (p.anulado) continue;
    r.pedidos++; r.vendido += p.total; r.efectivo += p.paidCash; r.transferencia += p.paidTransfer;
    const s = saldo(p);
    if (s > 0) r.porCobrar += s; else r.aDevolver -= s;
    for (const l of p.lines) {
      const a = alimentos.get(l.itemId) ?? { itemId: l.itemId, name: l.name, vendidos: 0, importe: 0 };
      a.vendidos += l.quantity; a.importe += l.price * l.quantity;
      alimentos.set(l.itemId, a);
    }
  }
  return { ...r, alimentos: [...alimentos.values()].sort((a, b) => b.vendidos - a.vendidos) };
}

/** Las cuentas en texto, para mandarlas por WhatsApp. @param {string} titulo @param {(Cuenta & { name: string })[]} pedidos */
export function cuentasEnTexto(titulo, pedidos) {
  const r = resumen(pedidos), deben = pedidos.filter((p) => !p.anulado && saldo(p) > 0);
  return [
    `Buffet del ${titulo}`, "", `Vendido: ${pesos(r.vendido)}`, `En efectivo: ${pesos(r.efectivo)}`, `Por transferencia: ${pesos(r.transferencia)}`,
    ...(deben.length ? [`Falta cobrar: ${pesos(r.porCobrar)}`, "", "Quién debe:", ...deben.map((p) => `${p.name}: ${pesos(saldo(p))}`)] : []),
    ...(r.aDevolver ? [`Hay que devolver: ${pesos(r.aDevolver)}`] : []),
    ...(r.alimentos.length ? ["", "Lo que se vendió:", ...r.alimentos.map((a) => `${a.vendidos} ${a.name}, ${pesos(a.importe)}`)] : []),
  ].join("\n");
}
