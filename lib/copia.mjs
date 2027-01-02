// Copias de seguridad. Las hace el sitio (ver lib/copias.ts) y las vuelve a cargar prisma/restaurar.mjs.
import { crc32 } from "node:zlib";

/** @typedef {import("@prisma/client").PrismaClient} Base */
/** @typedef {{ hecha: string; migracion: string | null; tablas: Record<string, Record<string, unknown>[]> }} Copia */

// Nunca se copian contraseñas, sesiones ni intentos de ingreso. De cada cuenta va solo el email: así el registro sigue diciendo quién hizo cada cosa.
const SIN_COPIAR = ["AuthSession", "LoginAttempt", "LoginFailure", "_prisma_migrations"], CUENTAS = "Admin";
const comilla = (/** @type {string} */ n) => `"${n.replaceAll('"', '""')}"`, literal = (/** @type {string} */ n) => `'${n.replaceAll("'", "''")}'`;

/** Todo lo cargado en el sitio. Las tablas se le preguntan a la base: si mañana se agrega una, entra sola. @param {Base} db @returns {Promise<Copia>} */
export async function sacarCopia(db) {
  /** @type {{ t: string }[]} */
  const tablas = await db.$queryRawUnsafe("select table_name t from information_schema.tables where table_schema = current_schema() and table_type = 'BASE TABLE' order by 1");
  const partes = tablas.filter(({ t }) => !SIN_COPIAR.includes(t)).map(({ t }) => `${literal(t)}, (select coalesce(json_agg(f), '[]') from ${t === CUENTAS ? '(select "id", "email" from "Admin")' : comilla(t)} f)`);
  // En una sola consulta: es una foto de un mismo instante, aunque alguien esté cargando algo.
  /** @type {{ copia: string }[]} */
  const [{ copia }] = await db.$queryRawUnsafe(`select json_build_object('migracion', (select max(migration_name) from "_prisma_migrations" where finished_at is not null), 'tablas', json_build_object(${partes.join(", ")}))::text copia`);
  return { hecha: new Date().toISOString(), ...JSON.parse(copia) };
}

/** Carga una copia en una base vacía: o entra toda, o no entra nada. Devuelve cuántas filas cargó de cada tabla. @param {Base} db @param {Copia} copia */
export function restaurarCopia(db, { tablas }) {
  return db.$transaction(async (tx) => {
    /** @type {{ t: string; c: string; d: string | null }[]} */
    const columnas = await tx.$queryRawUnsafe("select table_name t, column_name c, column_default d from information_schema.columns where table_schema = current_schema()");
    /** @type {{ de: string; a: string }[]} */
    const vinculos = await tx.$queryRawUnsafe("select d.relname::text de, a.relname::text a from pg_constraint c join pg_class d on d.oid = c.conrelid join pg_class a on a.oid = c.confrelid where c.contype = 'f' and d.relnamespace = current_schema()::regnamespace");
    const faltan = new Set(Object.keys(tablas).filter((t) => columnas.some((x) => x.t === t)));
    for (const t of faltan) if (t !== CUENTAS && (await tx.$queryRawUnsafe(`select 1 from ${comilla(t)} limit 1`)).length) throw new Error(`La base no está vacía: ${t} ya tiene datos. No se cambió nada.`);
    /** @type {Record<string, number>} */
    const cargadas = {};
    while (faltan.size) {
      // Primero lo que otros necesitan: un pedido no entra antes que su buffet.
      const t = [...faltan].find((x) => !vinculos.some((v) => v.de === x && v.a !== x && faltan.has(v.a)));
      if (!t) throw new Error("No se puede decidir en qué orden cargar las tablas.");
      faltan.delete(t);
      const filas = t === CUENTAS ? tablas[t].map((f) => ({ ...f, hash: "" })) : tablas[t];   // sin contraseña no se puede entrar: se pone con crear-admin.mjs
      // Solo las columnas que existen en los dos lados: una copia vieja entra igual en una versión más nueva del sitio.
      const suyas = Object.keys(filas[0] ?? {}).filter((c) => columnas.some((x) => x.t === t && x.c === c)).map(comilla).join(", ");
      cargadas[t] = suyas ? await tx.$executeRawUnsafe(`insert into ${comilla(t)} (${suyas}) select ${suyas} from json_populate_recordset(null::${comilla(t)}, $1::text::json) on conflict do nothing`, JSON.stringify(filas)) : 0;
      if (t !== CUENTAS && cargadas[t] !== filas.length) throw new Error(`${t}: entraron ${cargadas[t]} filas de ${filas.length}. No se cambió nada.`);
    }
    // Los contadores siguen desde el último número usado.
    for (const { t, c } of columnas.filter((x) => x.d?.startsWith("nextval("))) await tx.$queryRawUnsafe(`select setval(pg_get_serial_sequence(${literal(comilla(t))}, ${literal(c)}), (select coalesce(max(${comilla(c)}), 0) + 1 from ${comilla(t)}), false)`);
    return cargadas;
  }, { timeout: 120_000 });
}

export const GUARDADAS = 30;
/** Las copias que ya se pueden borrar: todas menos las últimas. El nombre es la fecha, así que se ordenan solas. @param {string[]} nombres */
export const sobran = (nombres, cuantas = GUARDADAS) => [...nombres].sort().reverse().slice(cuantas);

// El .zip para bajar. Va sin comprimir, porque los PDF ya lo están, y de a un archivo: así no hace falta tener todo en memoria.
const LOCAL = 0x04034b50, INDICE = 0x02014b50, FIN = 0x06054b50, UTF8 = 0x0800, ROTO = "Este archivo no es una copia del sitio, o quedó cortado.";
/** Junta números en el orden del formato: cada uno es [valor, cuántos bytes ocupa]. @param {...[number, number]} campos */
const bytes = (...campos) => {
  const b = Buffer.alloc(campos.reduce((n, [, largo]) => n + largo, 0));
  let i = 0;
  for (const [valor, largo] of campos) i = b.writeUIntLE(valor, i, largo);
  return b;
};
/** @param {Iterable<{ nombre: string; datos: Buffer }> | AsyncIterable<{ nombre: string; datos: Buffer }>} archivos */
export async function* zip(archivos, cuando = new Date()) {
  // El formato guarda la hora local, sin decir de dónde: va la de Buenos Aires.
  const d = new Date(cuando.getTime() - 3 * 36e5), hora = d.getUTCHours() << 11 | d.getUTCMinutes() << 5 | d.getUTCSeconds() >> 1, dia = d.getUTCFullYear() - 1980 << 9 | d.getUTCMonth() + 1 << 5 | d.getUTCDate();
  const indice = [];
  let desde = 0;
  for await (const { nombre, datos } of archivos) {
    const n = Buffer.from(nombre), ficha = bytes([20, 2], [UTF8, 2], [0, 2], [hora, 2], [dia, 2], [crc32(datos), 4], [datos.length, 4], [datos.length, 4], [n.length, 2], [0, 2]);
    const cabeza = Buffer.concat([bytes([LOCAL, 4]), ficha, n]);
    indice.push(Buffer.concat([bytes([INDICE, 4], [20, 2]), ficha, bytes([0, 2], [0, 2], [0, 2], [0, 4], [desde, 4]), n]));
    yield cabeza;
    yield datos;
    desde += cabeza.length + datos.length;
  }
  const final = Buffer.concat(indice), cuantos = indice.length;
  yield Buffer.concat([final, bytes([FIN, 4], [0, 2], [0, 2], [cuantos, 2], [cuantos, 2], [final.length, 4], [desde, 4], [0, 2])]);
}
/** Abre un .zip hecho acá y comprueba que no se haya dañado. @param {Buffer} b */
export function abrirZip(b) {
  const fin = b.length - 22, archivos = /** @type {Map<string, Buffer>} */ (new Map());
  if (fin < 0 || b.readUInt32LE(fin) !== FIN) throw new Error(ROTO);
  for (let i = b.readUInt32LE(fin + 16), quedan = b.readUInt16LE(fin + 10); quedan; quedan--) {
    if (b.readUInt32LE(i) !== INDICE) throw new Error(ROTO);
    const largo = b.readUInt32LE(i + 20), n = b.readUInt16LE(i + 28), local = b.readUInt32LE(i + 42), nombre = b.toString("utf8", i + 46, i + 46 + n);
    const inicio = local + 30 + n, datos = b.subarray(inicio, inicio + largo);
    if (crc32(datos) !== b.readUInt32LE(i + 16)) throw new Error(`La copia está dañada: no se puede leer ${nombre}.`);
    archivos.set(nombre, datos);
    i += 46 + n;
  }
  return archivos;
}
