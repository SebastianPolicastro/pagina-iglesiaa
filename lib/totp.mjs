// Códigos de seis números que cambian cada 30 segundos (RFC 6238), los mismos que muestran Google Authenticator y otras apps.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const LETRAS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
/** @param {Uint8Array} bytes */
export const aBase32 = (bytes) => {
  const bits = [...bytes].map((b) => b.toString(2).padStart(8, "0")).join("");
  return (bits.match(/.{1,5}/g) ?? []).map((t) => LETRAS[parseInt(t.padEnd(5, "0"), 2)]).join("");
};
/** @param {string} texto */
const deBase32 = (texto) => Buffer.from((([...texto].map((l) => LETRAS.indexOf(l).toString(2).padStart(5, "0")).join("")).match(/.{8}/g) ?? []).map((t) => parseInt(t, 2)));

export const nuevoSecreto = () => aBase32(randomBytes(20));
/** @param {string} secreto @param {number} paso */
export function codigoDe(secreto, paso) {
  const momento = Buffer.alloc(8);
  momento.writeBigUInt64BE(BigInt(paso));
  const h = createHmac("sha1", deBase32(secreto)).update(momento).digest(), desde = h[19] & 15;
  return String((h.readUInt32BE(desde) & 0x7fffffff) % 1e6).padStart(6, "0");
}
/**
 * Devuelve el paso de 30 segundos al que corresponde el código, o null. Admite un paso de diferencia por si el reloj del teléfono está corrido.
 * @param {string} secreto @param {string} codigo
 */
export function pasoDe(secreto, codigo, ahora = Date.now()) {
  if (!/^\d{6}$/.test(codigo)) return null;
  const actual = Math.floor(ahora / 30000);
  return [actual, actual - 1, actual + 1].find((paso) => timingSafeEqual(Buffer.from(codigoDe(secreto, paso)), Buffer.from(codigo))) ?? null;
}
