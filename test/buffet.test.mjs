import test from "node:test";
import assert from "node:assert/strict";
import { alimentoSchema, conStock, cuentasEnTexto, desdeCuandoReabrir, llano, mismosRenglones, pagoAlReintentar, numerar, pedidoSchema, pendiente, pesos, precioSchema, quedoAbierto, resumen, saldo, totalDe } from "../lib/buffet.mjs";

const linea = (itemId, price, quantity) => ({ itemId, name: itemId, price, quantity, delivered: 0 });
const pedido = (lines, extra = {}) => ({ lines, total: totalDe(lines), paidCash: 0, paidTransfer: 0, entregado: false, anulado: false, ...extra });

test("los precios se entienden como se escriben acá, y los dudosos se rechazan", () => {
  for (const [texto, valor] of [["3500", 3500], ["3.500", 3500], ["$ 3.500", 3500], ["1.250.000", 1250000], ["0", 0]]) assert.equal(precioSchema.parse(texto), valor, texto);
  for (const texto of ["", "3.50", "3500,50", "-100", "gratis", "3.5000", "99.999.999"]) assert.equal(precioSchema.safeParse(texto).success, false, texto);
  assert.equal(alimentoSchema.safeParse({ name: "  ", price: "100" }).success, false);
});

test("los importes se escriben con punto de miles", () => {
  assert.deepEqual([0, 950, 3500, 1250000, -1500].map(pesos), ["$0", "$950", "$3.500", "$1.250.000", "-$1.500"]);
});

test("un pedido necesita nombre y al menos un alimento, sin repetidos ni cantidades raras", () => {
  const base = { id: "a", dayId: "d", name: "Marta", note: "", pago: "", lines: [{ itemId: "x", quantity: 2 }] };
  assert.equal(pedidoSchema.safeParse(base).success, true);
  for (const mal of [{ name: " " }, { lines: [] }, { pago: "fiado" }, { lines: [{ itemId: "x", quantity: 0 }] }, { lines: [{ itemId: "x", quantity: 1.5 }] }, { lines: [{ itemId: "x", quantity: 1 }, { itemId: "x", quantity: 1 }] }])
    assert.equal(pedidoSchema.safeParse({ ...base, ...mal }).success, false, JSON.stringify(mal));
});

test("al reintentar un pedido, vale el pago que se marcó después del corte", () => {
  const p = (paidCash, paidTransfer) => ({ total: 3000, paidCash, paidTransfer }), r = (...x) => Object.values(pagoAlReintentar(...x));
  assert.deepEqual(r(p(0, 0), "efectivo", 3000), [3000, 0]);
  assert.deepEqual(r(p(3000, 0), "transferencia", 3000), [0, 3000], "no se cuenta dos veces");
  assert.deepEqual(r(p(3000, 0), "efectivo", 4000), [4000, 0], "sumó algo antes de reintentar");
  assert.deepEqual(r(p(3000, 0), "", 3000), [3000, 0], "lo cobró otra persona: no se borra");
  assert.deepEqual(r(p(1000, 2000), "efectivo", 3000), [1000, 2000]);
});

test("un pedido queda pendiente hasta que se entrega y se cobra justo", () => {
  const lines = [linea("empanada", 1000, 3)];
  assert.equal(pendiente(pedido(lines)), true);
  assert.equal(pendiente(pedido(lines, { entregado: true })), true);
  assert.equal(pendiente(pedido(lines, { entregado: true, paidCash: 3000 })), false);
  assert.equal(pendiente(pedido(lines, { entregado: true, paidCash: 5000 })), true, "falta devolver");
  assert.equal(pendiente(pedido(lines, { anulado: true })), false);
  assert.equal(saldo(pedido(lines, { paidTransfer: 5000 })), -2000);
});

test("el resumen separa efectivo y transferencia, y no cuenta los anulados", () => {
  const r = resumen([
    pedido([linea("empanada", 1000, 3), linea("gaseosa", 1500, 1)], { paidCash: 4500, entregado: true }),
    pedido([linea("empanada", 1000, 2)], { paidTransfer: 1000 }),
    pedido([linea("gaseosa", 1500, 1)], { paidCash: 2000 }),
    pedido([linea("empanada", 1000, 50)], { anulado: true, paidCash: 50000 }),
  ]);
  assert.deepEqual([r.pedidos, r.vendido, r.efectivo, r.transferencia, r.porCobrar, r.aDevolver], [3, 8000, 6500, 1000, 1000, 500]);
  assert.deepEqual(r.alimentos.map((a) => [a.name, a.vendidos, a.importe]), [["empanada", 5, 5000], ["gaseosa", 2, 3000]]);
});

test("un buffet que pasa la medianoche no figura como abierto de otro día, y se puede reabrir", () => {
  const abierto = new Date("2026-12-26T23:00:00-03:00"), a = (t) => new Date(t).getTime();
  assert.equal(quedoAbierto(abierto, a("2026-12-27T00:30:00-03:00")), false);
  assert.equal(quedoAbierto(abierto, a("2026-12-27T19:00:00-03:00")), true);
  assert.ok(new Date("2026-12-27T00:10:00-03:00") > desdeCuandoReabrir(a("2026-12-27T00:15:00-03:00")));
  assert.ok(new Date("2026-12-27T00:10:00-03:00") < desdeCuandoReabrir(a("2026-12-27T19:00:00-03:00")));
});

test("las cuentas para compartir dicen quién debe y no cuentan los anulados", () => {
  const texto = cuentasEnTexto("domingo 27", [
    { ...pedido([linea("Empanada", 1000, 3)], { paidCash: 3000 }), name: "Marta" },
    { ...pedido([linea("Empanada", 1000, 2)], { paidTransfer: 500 }), name: "José" },
    { ...pedido([linea("Empanada", 1000, 9)], { anulado: true }), name: "Nadie" },
  ]);
  for (const t of ["Buffet del domingo 27", "Vendido: $5.000", "Falta cobrar: $1.500", "José: $1.500", "5 Empanada, $5.000"]) assert.ok(texto.includes(t), t);
  assert.doesNotMatch(texto, /Nadie|Marta:/);
});

test("se reconoce el mismo nombre y el mismo pedido aunque se escriban distinto", () => {
  assert.equal(llano("  JOSÉ  luis "), llano("José Luis"));
  assert.notEqual(llano("José"), llano("Josefa"));
  assert.equal(mismosRenglones([{ itemId: "a", quantity: 1 }, { itemId: "b", quantity: 2 }], [{ itemId: "b", quantity: 2 }, { itemId: "a", quantity: 1 }]), true);
  assert.equal(mismosRenglones([{ itemId: "a", quantity: 1 }], [{ itemId: "a", quantity: 2 }]), false);
});

test("al eliminar un pedido los números se corren, y al recuperarlo vuelven", () => {
  const ps = [1, 2, 5].map((number) => ({ number, anulado: false })), ver = (l) => numerar(l).filter((p) => !p.anulado).map((p) => p.number);
  assert.deepEqual(ver(ps), [1, 2, 3]);
  assert.deepEqual(ver([{ ...ps[0], anulado: true }, ps[1], ps[2]]), [1, 2]);
  assert.deepEqual(ver([{ number: 1, anulado: true }, { number: 2, anulado: false }]), [1], "eliminar el único y cargar otro empieza en 1");
});

test("la aclaración es de cada comida, y si otra persona la cambió se nota", () => {
  const r = pedidoSchema.parse({ id: "a", dayId: "d", name: "Marta", note: "", pago: "", lines: [{ itemId: "x", quantity: 2, note: " una sin cebolla " }, { itemId: "y", quantity: 1 }] });
  assert.deepEqual(r.lines.map((l) => l.note), ["una sin cebolla", ""]);
  assert.equal(mismosRenglones([{ itemId: "a", quantity: 1, note: "" }], [{ itemId: "a", quantity: 1, note: "sin sal" }]), false);
});

test("el stock es opcional, y los números raros se rechazan", () => {
  const con = (stock) => alimentoSchema.safeParse({ name: "Locro", price: "3500", stock });
  for (const [texto, valor] of [["", null], [" ", null], ["0", 0], ["20", 20]]) assert.equal(con(texto).data?.stock, valor, texto);
  for (const texto of ["-1", "2.5", "veinte", "99999"]) assert.equal(con(texto).success, false, texto);
});

test("el stock baja con cada pedido, vuelve al eliminarlo y se termina solo", () => {
  const item = { id: "locro", available: true, stock: 20 }, ver = (ps, i = item) => { const [r] = conStock([i], ps); return [r.van, r.quedan, r.hay]; };
  const a = pedido([linea("locro", 100, 15)]), b = pedido([linea("locro", 100, 5)], { entregado: true });
  assert.deepEqual(ver([]), [0, 20, true]);
  assert.deepEqual(ver([a]), [15, 5, true]);
  assert.deepEqual(ver([a, b]), [20, 0, false]);
  assert.deepEqual(ver([{ ...a, anulado: true }, b]), [5, 15, true]);
  assert.deepEqual(ver([a, b], { ...item, stock: null }), [20, null, true], "sin límite");
  assert.deepEqual(ver([], { ...item, available: false }), [0, 20, false], "marcada a mano");
});
