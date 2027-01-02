import test from "node:test";
import assert from "node:assert/strict";
import { fechasDe, opcionesDelMes } from "../lib/repetir.mjs";

const dias = (r) => r?.map((f) => f.slice(0, 10));

test("una vez es una sola fecha", () => assert.deepEqual(fechasDe({ inicio: "2027-01-10T09:30", repite: "" }), ["2027-01-10T09:30"]));
test("el segundo domingo de cada mes, a la misma hora y pasando de año", () => {
  assert.deepEqual(fechasDe({ inicio: "2026-11-08T09:30", repite: "mes", cada: "semana", veces: 4 }), ["2026-11-08T09:30", "2026-12-13T09:30", "2027-01-10T09:30", "2027-02-14T09:30"]);
});
test("el último sábado de cada mes, aunque a veces sea el cuarto y a veces el quinto", () => {
  const esperado = ["2027-01-30", "2027-02-27", "2027-03-27", "2027-04-24", "2027-05-29"];
  assert.deepEqual(dias(fechasDe({ inicio: "2027-01-30T19:30", repite: "mes", cada: "ultimo", veces: 5 })), esperado);
  // Un quinto sábado no existe todos los meses: se toma como el último
  assert.deepEqual(dias(fechasDe({ inicio: "2027-01-30T19:30", repite: "mes", cada: "semana", veces: 5 })), esperado);
});
test("el mismo número de día; si el mes es más corto, su último día", () => {
  assert.deepEqual(dias(fechasDe({ inicio: "2028-01-31T20:00", repite: "mes", cada: "dia", veces: 4 })), ["2028-01-31", "2028-02-29", "2028-03-31", "2028-04-30"]);
});
test("varias fechas: ordenadas, sin repetir y sin los campos vacíos", () => {
  assert.deepEqual(fechasDe({ inicio: "2027-01-15T21:00", repite: "fechas", otras: ["2027-02-05", "", "2027-01-29", "2027-02-05", "2027-01-15"] }), ["2027-01-15T21:00", "2027-01-29T21:00", "2027-02-05T21:00"]);
});
test("lo que no se entiende no se adivina", () => {
  const inicio = "2027-01-10T09:30";
  for (const x of [{ inicio: "", repite: "" }, { inicio: "2027-02-30T10:00", repite: "" }, { inicio, repite: "nunca" }, { inicio, repite: "mes", cada: "dia", veces: 1 }, { inicio, repite: "mes", cada: "dia", veces: 13 }, { inicio, repite: "mes", cada: "x", veces: 3 }, { inicio, repite: "fechas", otras: [] }, { inicio, repite: "fechas", otras: ["2027-13-01"] }, { inicio, repite: "fechas", otras: Array.from({ length: 30 }, (_, i) => `2027-03-${String(i + 1).padStart(2, "0")}`) }]) assert.equal(fechasDe(x), null, JSON.stringify(x));
});
test("las opciones del mes se dicen con la fecha elegida", () => {
  assert.deepEqual(opcionesDelMes("2027-01-10T09:30"), [["semana", "El segundo domingo"], ["dia", "El día 10"]]);
  assert.deepEqual(opcionesDelMes("2027-02-27T09:30"), [["semana", "El cuarto sábado"], ["ultimo", "El último sábado"], ["dia", "El día 27"]]);
  assert.deepEqual(opcionesDelMes("2027-01-30T09:30"), [["ultimo", "El último sábado"], ["dia", "El día 30"]]);
  assert.equal(opcionesDelMes("").length, 3);
});
