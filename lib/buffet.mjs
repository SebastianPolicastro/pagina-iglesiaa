// Reglas del buffet que comparten la pantalla y el servidor. Los precios van en pesos enteros.
import { z } from "zod";

/** @typedef {{ itemId: string; name: string; price: number; quantity: number }} Renglon */
/** @typedef {{ total: number; paidCash: number; paidTransfer: number; entregado: boolean; anulado: boolean; lines: Renglon[] }} Cuenta */

export const MAX_CANTIDAD = 99;
const nombre = z.string().trim().min(1).max(80);
const id = z.string().regex(/^[\w-]{1,64}$/);
const monto = z.number().int().min(-100_000_000).max(100_000_000);

// "3500", "3.500" y "$ 3.500" valen lo mismo. "3.50" o "3500,50" se rechazan: es mejor preguntar que cobrar mal.
export const precioSchema = z.string().transform((v) => v.replace(/[\s$]/g, "")).pipe(z.string().regex(/^(\d{1,7}|\d{1,3}(\.\d{3}){1,2})$/))
  .transform((v) => Number(v.replaceAll(".", ""))).pipe(z.number().max(9_999_999));
export const alimentoSchema = z.object({ name: nombre, price: precioSchema });
export const pedidoSchema = z.object({
  id, dayId: id, name: nombre, note: z.string().trim().max(200),
  pago: z.enum(["", "efectivo", "transferencia"]),
  lines: z.array(z.object({ itemId: id, quantity: z.number().int().min(1).max(MAX_CANTIDAD) })).min(1).max(100)
    .refine((lines) => new Set(lines.map((l) => l.itemId)).size === lines.length),
});
const pagado = z.object({ paidCash: monto, paidTransfer: monto });
export const pagoSchema = z.object({ id, total: monto, antes: pagado, ahora: pagado });

/** @param {number} n */
export const pesos = (n) => `${n < 0 ? "-" : ""}$${String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, ".")}`;
/** @param {{ price: number; quantity: number }[]} lines */
export const totalDe = (lines) => lines.reduce((suma, l) => suma + l.price * l.quantity, 0);
/** Lo que falta cobrar. Si es negativo, hay que devolver. @param {{ total: number; paidCash: number; paidTransfer: number }} p */
export const saldo = (p) => p.total - p.paidCash - p.paidTransfer;
/** Montos con los que se suele pagar: los redondos que siguen a lo que hay que cobrar. @param {number} monto */
export const billetes = (monto) => [...new Set([1000, 5000, 10_000, 20_000].map((b) => Math.ceil(monto / b) * b))].filter((b) => b > monto).slice(0, 3);
/** @param {Cuenta} p */
export const pendiente = (p) => !p.anulado && (!p.entregado || saldo(p) !== 0);

/** @param {Cuenta[]} pedidos */
export function resumen(pedidos) {
  const r = { pedidos: 0, vendido: 0, efectivo: 0, transferencia: 0, porCobrar: 0, aDevolver: 0 };
  /** @type {Map<string, { itemId: string; name: string; vendidos: number; faltan: number; importe: number }>} */
  const alimentos = new Map();
  for (const p of pedidos) {
    if (p.anulado) continue;
    r.pedidos++; r.vendido += p.total; r.efectivo += p.paidCash; r.transferencia += p.paidTransfer;
    const s = saldo(p);
    if (s > 0) r.porCobrar += s; else r.aDevolver -= s;
    for (const l of p.lines) {
      const a = alimentos.get(l.itemId) ?? { itemId: l.itemId, name: l.name, vendidos: 0, faltan: 0, importe: 0 };
      a.vendidos += l.quantity; a.importe += l.price * l.quantity;
      if (!p.entregado) a.faltan += l.quantity;
      alimentos.set(l.itemId, a);
    }
  }
  return { ...r, alimentos: [...alimentos.values()].sort((a, b) => b.vendidos - a.vendidos) };
}
