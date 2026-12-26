import test from "node:test";
import assert from "node:assert/strict";
import { aBase32, codigoDe, nuevoSecreto, pasoDe } from "../lib/totp.mjs";

const secreto = aBase32(Buffer.from("12345678901234567890"));

test("los códigos coinciden con los ejemplos del estándar (RFC 6238)", () => {
  for (const [segundos, codigo] of [[59, "287082"], [1111111109, "081804"], [1234567890, "005924"], [20000000000, "353130"]]) assert.equal(codigoDe(secreto, Math.floor(segundos / 30)), codigo);
});

test("acepta un paso de diferencia y nada más", () => {
  const ahora = 1234567890000, paso = Math.floor(ahora / 30000);
  for (const d of [-1, 0, 1]) assert.equal(pasoDe(secreto, codigoDe(secreto, paso + d), ahora), paso + d);
  assert.equal(pasoDe(secreto, codigoDe(secreto, paso + 3), ahora), null);
  for (const malo of ["", "12345", "abcdef", "1234567"]) assert.equal(pasoDe(secreto, malo, ahora), null);
});

test("cada secreto es distinto y tiene 160 bits", () => {
  assert.match(nuevoSecreto(), /^[A-Z2-7]{32}$/);
  assert.notEqual(nuevoSecreto(), nuevoSecreto());
});
