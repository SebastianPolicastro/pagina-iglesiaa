import test from "node:test";
import assert from "node:assert/strict";
import { alReves, aplicar, cambioDe, cocinaSchema, estadoDe, porPreparar, unidades } from "../lib/cocina.mjs";

const linea = (itemId, quantity, extra = {}) => ({ itemId, name: itemId, quantity, delivered: 0, started: 0, ready: 0, ...extra });
const pedido = (number, lines, extra = {}) => ({ id: `p${number}`, number, entregado: false, anulado: false, lines, ...extra });
const cuenta = (pedidos, item) => porPreparar(pedidos).find((t) => t.itemId === item)?.pendientes ?? 0;

test("cuenta unidades, no pedidos: 2 y 3 hamburguesas son 5", () => {
  const ps = [pedido(1, [linea("hamburguesa", 2)]), pedido(2, [linea("hamburguesa", 3), linea("gaseosa", 1)])];
  assert.equal(cuenta(ps, "hamburguesa"), 5);
  assert.deepEqual(porPreparar(ps)[0].en.map((x) => [x.pedido.number, x.u.pendientes]), [[1, 2], [2, 3]]);
  assert.equal(cuenta(Array.from({ length: 10 }, (_, i) => pedido(i, [linea("hamburguesa", 1)])), "hamburguesa"), 10);
});

test("lo listo, lo entregado y lo cancelado deja de contar", () => {
  const l = linea("hamburguesa", 3);
  assert.equal(cuenta([pedido(1, [{ ...l, started: 3 }])], "hamburguesa"), 3, "en preparación todavía falta");
  assert.equal(cuenta([pedido(1, [{ ...l, started: 3, ready: 2 }])], "hamburguesa"), 1);
  assert.equal(cuenta([pedido(1, [l], { entregado: true })], "hamburguesa"), 0);
  assert.equal(cuenta([pedido(1, [l], { anulado: true })], "hamburguesa"), 0);
  assert.equal(cuenta([pedido(1, [{ ...l, delivered: 2 }])], "hamburguesa"), 1, "se sumó una a un pedido ya entregado");
});

test("el estado del pedido sale de sus renglones", () => {
  const e = (...lines) => estadoDe(pedido(1, lines));
  assert.equal(e(linea("a", 2), linea("b", 1)), "pendiente");
  assert.equal(e(linea("a", 2, { started: 1 }), linea("b", 1)), "en preparación");
  assert.equal(e(linea("a", 2, { started: 2, ready: 2 }), linea("b", 1)), "en preparación");
  assert.equal(e(linea("a", 2, { started: 2, ready: 2 }), linea("b", 1, { started: 1, ready: 1 })), "listo");
});

test("cada lugar ve solo lo suyo", () => {
  const ps = [pedido(1, [linea("hamburguesa", 2), linea("gaseosa", 4)])];
  assert.deepEqual(porPreparar(ps, (i) => i === "gaseosa").map((t) => [t.itemId, t.pendientes]), [["gaseosa", 4]]);
});

test("el servidor rechaza cantidades imposibles y renglones repetidos", () => {
  const c = cambioDe(pedido(1, [linea("a", 2)]), linea("a", 2), "listo");
  assert.equal(cocinaSchema.safeParse([c]).success, true);
  for (const mal of [[], [c, c], [{ ...c, ahora: { started: 1, ready: 2 } }], [{ ...c, ahora: { started: 3, ready: 0 } }], [{ ...c, ahora: { started: 1, ready: -1 } }]]) assert.equal(cocinaSchema.safeParse(mal).success, false, JSON.stringify(mal));
});

test("con miles de toques al azar, el total siempre coincide con los pedidos y deshacer vuelve exacto", () => {
  let semilla = 7;
  const azar = (n) => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return Math.floor(semilla / 65536) % n; };
  let ps = Array.from({ length: 12 }, (_, i) => pedido(i, ["a", "b", "c"].slice(0, 1 + azar(3)).map((x) => linea(x, 1 + azar(5)))));
  for (let k = 0; k < 5000; k++) {
    const p = ps[azar(ps.length)], l = p.lines[azar(p.lines.length)], que = azar(7);
    if (que === 0) ps = ps.map((x) => x === p ? { ...p, entregado: !p.entregado } : x);
    else if (que === 1) ps = ps.map((x) => x === p ? { ...p, anulado: !p.anulado } : x);
    else if (que === 2) ps = ps.map((x) => x === p ? { ...p, lines: p.lines.map((y) => { if (y !== l) return y; const q = 1 + azar(6); return { ...y, quantity: q, started: Math.min(y.started, q), ready: Math.min(y.ready, q) }; }) } : x);
    else if (!p.entregado && !p.anulado) {
      const cs = [cambioDe(p, l, ["empezar", "una", "listo", "volver"][que - 3])];
      assert.equal(cocinaSchema.safeParse(cs).success, true, JSON.stringify([l, cs]));
      const ahora = aplicar(ps, cs);
      assert.deepEqual(aplicar(ahora, alReves(cs)), ps);
      ps = ahora;
    }
    for (const x of ps) for (const y of x.lines) { const u = unidades(x, y); assert.equal(u.sinEmpezar + u.enPreparacion + u.paraEntregar + u.entregadas, y.quantity); assert.ok(Object.values(u).every((v) => v >= 0)); }
    for (const item of ["a", "b", "c"]) assert.equal(cuenta(ps, item), ps.filter((x) => !x.anulado && !x.entregado).flatMap((x) => x.lines).filter((y) => y.itemId === item).reduce((s, y) => s + y.quantity - y.ready, 0));
  }
});
