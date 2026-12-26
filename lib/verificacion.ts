import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { nuevoSecreto, pasoDe } from "@/lib/totp.mjs";

// El secreto de cada cuenta se guarda cifrado: con la base sola no se pueden generar códigos.
const clave = () => createHash("sha256").update(`totp:${process.env.AUTH_SECRET!}`).digest();
const cifrar = (texto: string) => {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", clave(), iv), datos = Buffer.concat([c.update(texto, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), datos]).toString("base64");
};
export const descifrar = (texto: string) => {
  const b = Buffer.from(texto, "base64"), d = createDecipheriv("aes-256-gcm", clave(), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8");
};

export const limpio = (codigo: FormDataEntryValue | null) => typeof codigo === "string" ? codigo.replace(/\s/g, "").slice(0, 10) : "";
export const empezar = (id: string) => db.admin.updateMany({ where: { id, totp: null }, data: { totpPendiente: cifrar(nuevoSecreto()) } });

// Se activa recién cuando la persona demuestra que su app ya da códigos correctos: así nadie queda afuera por un error al cargarla.
export async function activar(id: string, codigo: string) {
  const a = await db.admin.findUnique({ where: { id } });
  const paso = a?.totpPendiente ? pasoDe(descifrar(a.totpPendiente), codigo) : null;
  if (!a || paso === null) return false;
  return (await db.admin.updateMany({ where: { id, totp: null, totpPendiente: a.totpPendiente }, data: { totp: a.totpPendiente, totpPendiente: null, totpPaso: paso } })).count === 1;
}
// Cada código sirve una sola vez, aunque lleguen dos pedidos a la vez.
export async function codigoCorrecto(id: string, codigo: string) {
  const a = await db.admin.findUnique({ where: { id } });
  const paso = a?.totp ? pasoDe(descifrar(a.totp), codigo) : null;
  if (paso === null) return false;
  return (await db.admin.updateMany({ where: { id, OR: [{ totpPaso: null }, { totpPaso: { lt: paso } }] }, data: { totpPaso: paso } })).count === 1;
}
export const desactivar = (id: string) => db.admin.update({ where: { id }, data: { totp: null, totpPendiente: null, totpPaso: null } });
