import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

// El visor toma de public/pdfjs las letras y los lectores de imágenes de la biblioteca. Si se actualiza una sin la otra, algunos PDF se ven mal y nadie se entera.
const copia = new URL("../public/pdfjs/", import.meta.url), de = (carpeta) => new URL(`../node_modules/pdfjs-dist/${carpeta}/`, import.meta.url);
// Git puede cambiar los saltos de línea de los archivos de texto en Windows.
const leer = (carpeta, archivo) => readFileSync(new URL(archivo, carpeta), "latin1").replaceAll("\r\n", "\n");

test("los archivos del visor de PDF son los de la versión instalada de la biblioteca", () => {
  const originales = new Map(["standard_fonts", "wasm"].flatMap((c) => readdirSync(de(c)).map((a) => [a, de(c)])));
  const copiados = readdirSync(copia), copiar = "hay que copiarlo de nuevo desde node_modules/pdfjs-dist";
  for (const a of copiados) {
    assert.ok(originales.has(a), `${a} ya no viene con la biblioteca`);
    assert.ok(leer(copia, a) === leer(originales.get(a), a), `${a} es de otra versión: ${copiar}`);
  }
  for (const a of originales.keys()) if (/\.(pfb|ttf)$|_nowasm_fallback\.js$/.test(a)) assert.ok(copiados.includes(a), `Falta ${a}: ${copiar}`);
});
