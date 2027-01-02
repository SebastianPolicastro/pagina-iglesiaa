import test from "node:test";
import assert from "node:assert/strict";
import { dondeQuedo, recordar } from "../lib/lectura.mjs";

test("se recuerda la página de cada material por separado", () => {
  const guardado = recordar(recordar("{}", "a", 37, 120), "b", 4, 10);
  assert.equal(dondeQuedo(guardado, "a", 120), 37);
  assert.equal(dondeQuedo(guardado, "b", 10), 4);
  assert.equal(dondeQuedo(guardado, "c", 10), null);
});
test("en la primera página o al terminarlo no queda nada para seguir", () => {
  for (const pagina of [1, 120]) assert.equal(dondeQuedo(recordar(recordar("{}", "a", 37, 120), "a", pagina, 120), "a", 120), null, String(pagina));
});
test("un dato roto o de un PDF que ahora es más corto no ofrece una página que no existe", () => {
  for (const roto of ["", "null", "{mal", "[]", '{"a":"x"}', '{"a":2.5}', '{"a":-3}']) assert.equal(dondeQuedo(roto, "a", 120), null, roto);
  assert.equal(dondeQuedo('{"a":37}', "a", 20), null);
  assert.equal(dondeQuedo(recordar("null", "a", 5, 20), "a", 20), 5);
});
