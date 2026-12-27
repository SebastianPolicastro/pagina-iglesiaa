import test from "node:test";
import assert from "node:assert/strict";
import { archivoIcs, enlaceGoogle, esAndroid } from "../lib/agendar.mjs";

const url = "https://www.esperanzaboedo.com/calendario?mes=2026-12#evento-abc";
const e = { id: "abc", title: "Cena, canto; y más \\ oración", start: new Date("2026-12-26T22:30:00-03:00"), note: `Primera línea\r\nSegunda ${"ñandú 🙌 ".repeat(20)}` };
const ics = archivoIcs(e, url, new Date("2026-12-24T12:00:00Z"));
const entero = ics.replace(/\r\n /g, "");

test("agenda la hora de Buenos Aires, aunque cambie de día en hora universal, y no inventa el final", () => {
  assert.match(entero, /\r\nDTSTART:20261227T013000Z\r\n/);
  assert.doesNotMatch(entero, /DTEND|DURATION/);
  assert.equal(new URL(enlaceGoogle(e, url)).searchParams.get("dates"), "20261227T013000Z/20261227T013000Z");
});

test("escapa los signos del formato y no deja saltos de línea sueltos", () => {
  assert.ok(entero.includes("SUMMARY:Cena\\, canto\\; y más \\\\ oración\r\n"));
  assert.ok(entero.includes("DESCRIPTION:Primera línea\\nSegunda ñandú"));
  assert.doesNotMatch(ics, /[^\r]\n|\r[^\n]/);
});

test("ningún renglón pasa de 75 bytes ni corta una letra", () => {
  for (const r of ics.split("\r\n")) assert.ok(Buffer.byteLength(r) <= 75, r);
  assert.ok(entero.includes("ñandú 🙌 ".repeat(20).trim()));
});

test("el enlace de Google lleva título, detalle y dirección de la página", () => {
  const q = new URL(enlaceGoogle(e, url)).searchParams;
  assert.equal(q.get("text"), e.title);
  assert.ok(q.get("details").endsWith(url));
});

test("agenda el lugar y el final cuando están cargados", () => {
  const con = { ...e, place: "Cochabamba 3116, Boedo", end: new Date("2026-12-27T00:30:00-03:00") };
  const ics = archivoIcs(con, url).replace(/\r\n /g, "");
  assert.ok(ics.includes("DTEND:20261227T033000Z\r\n"));
  assert.ok(ics.includes("LOCATION:Cochabamba 3116\\, Boedo\r\n"));
  assert.equal(new URL(enlaceGoogle(con, url)).searchParams.get("location"), con.place);
});

test("reconoce Android, también con el sitio de escritorio, y no lo confunde con iPhone, iPad ni computadoras", () => {
  const si = ["Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36",
    "Mozilla/5.0 (Android 15; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0", "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"];
  const no = ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36", "", null];
  for (const n of si) assert.ok(esAndroid(n), n);
  for (const n of no) assert.ok(!esAndroid(n), String(n));
});
