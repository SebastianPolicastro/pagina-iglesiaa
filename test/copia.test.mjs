import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { abrirZip, sobran, zip } from "../lib/copia.mjs";

const archivos = [
  { nombre: "LEEME.txt", datos: Buffer.from("Copia de seguridad\r\n") },
  { nombre: "datos.json", datos: Buffer.from(JSON.stringify({ tablas: { Post: [{ title: "Campaña solidaria 🙌" }] } })) },
  { nombre: "pdfs/Módulo 1 (Líderes).pdf", datos: Buffer.from(Uint8Array.from({ length: 70_000 }, (_, i) => i * 7)) },
  { nombre: "pdfs/vacío.pdf", datos: Buffer.alloc(0) },
];
const armar = async (lista) => { const partes = []; for await (const p of zip(lista, new Date("2027-01-03T07:05:42Z"))) partes.push(p); return Buffer.concat(partes); };

test("lo que se guarda en el .zip vuelve igual, byte por byte", async () => {
  const vuelta = abrirZip(await armar(archivos));
  assert.deepEqual([...vuelta.keys()], archivos.map((a) => a.nombre));
  for (const { nombre, datos } of archivos) assert.deepEqual(vuelta.get(nombre), datos, nombre);
});

test("el .zip se abre con un programa común, con los nombres y la hora de Buenos Aires", { skip: spawnSync("python3", ["-V"]).error && "falta python3" }, async () => {
  const carpeta = mkdtempSync(join(tmpdir(), "copia-")), ruta = join(carpeta, "copia.zip");
  writeFileSync(ruta, await armar(archivos));
  const revisar = "import sys,zipfile; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; [print(i.filename, i.file_size, *i.date_time) for i in z.infolist()]";
  const salida = execFileSync("python3", ["-I", "-X", "utf8", "-c", revisar, ruta], { encoding: "utf8" }).trim().split("\n");
  assert.deepEqual(salida, archivos.map((a) => `${a.nombre} ${a.datos.length} 2027 1 3 4 5 42`));
  assert.ok(readFileSync(ruta).length > 70_000);
});

test("un archivo cortado o cambiado no se da por bueno", async () => {
  const entero = await armar(archivos);
  assert.throws(() => abrirZip(entero.subarray(0, entero.length - 30)), /no es una copia/i);
  const roto = Buffer.from(entero);
  roto[5000] ^= 1;   // en el medio del tercer archivo
  assert.throws(() => abrirZip(roto), /dañad/i);
});

test("se guardan las últimas 30 copias y se borran las más viejas", () => {
  const nombres = Array.from({ length: 34 }, (_, i) => `copias/${new Date(Date.UTC(2026, 11, 20 + i)).toISOString().slice(0, 10)}.json.gz`);
  const mezclados = [...nombres.slice(17), ...nombres.slice(0, 17)];
  assert.deepEqual(sobran(mezclados).sort(), nombres.slice(0, 4));
  assert.deepEqual(sobran(nombres.slice(0, 30)), []);
});
