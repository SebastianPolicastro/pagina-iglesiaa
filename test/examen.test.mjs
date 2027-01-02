import test from "node:test";
import assert from "node:assert/strict";
import { randomInt } from "node:crypto";
import { aciertos, armar, estadoDe, LETRAS, limpiarCodigo, MARGEN, nuevoCodigo, respuestasValidas, revisarExamen } from "../lib/examen.mjs";

const azar = (n) => randomInt(n);
const pregunta = (n) => ({ texto: `Pregunta ${n}`, opciones: [`bien ${n}`, "b", "c", "Todas las anteriores"], correcta: 0 });
const banco = Array.from({ length: 12 }, (_, i) => pregunta(i));

test("a cada persona le toca la cantidad pedida, sin repetir y con la correcta bien señalada", () => {
  const ordenes = new Set();
  for (let v = 0; v < 50; v++) {
    const mias = armar(banco, 5, azar);
    assert.equal(new Set(mias.map((p) => p.texto)).size, 5);
    for (const p of mias) {
      assert.equal(p.opciones[p.correcta], `bien ${p.texto.slice(9)}`);
      assert.equal(p.opciones.length, 4);
      assert.equal(p.opciones[3], "Todas las anteriores");
    }
    ordenes.add(mias.map((p) => p.texto + p.correcta).join());
  }
  assert.ok(ordenes.size > 45, "casi todas tienen que ser distintas");
  assert.equal(armar(banco, null, azar).length, 12);
});
test("la nota cuenta solo las correctas", () => {
  assert.equal(aciertos(banco.slice(0, 3), [0, 1, -1]), 1);
  assert.equal(aciertos(banco.slice(0, 2), []), 0);
});
test("solo se aceptan respuestas que existen", () => {
  const dos = banco.slice(0, 2);
  assert.ok(respuestasValidas([-1, 3], dos));
  for (const mal of [[0], [0, 4], [0, -2], [0, 1.5], [0, "1"], null, "01", [0, 0, 0]]) assert.ok(!respuestasValidas(mal, dos), JSON.stringify(mal));
});
test("el examen termina al entregar o al pasar el tiempo", () => {
  const ahora = Date.now(), t = { startedAt: new Date(ahora - 1000), deadline: new Date(ahora + 1000), finishedAt: null };
  assert.equal(estadoDe({ startedAt: null, deadline: null, finishedAt: null }), "sin empezar");
  assert.equal(estadoDe(t, ahora), "rindiendo");
  assert.equal(estadoDe({ ...t, finishedAt: new Date(ahora) }, ahora), "terminado");
  assert.equal(estadoDe(t, ahora + 1000 + MARGEN), "rindiendo");
  assert.equal(estadoDe(t, ahora + 1001 + MARGEN), "terminado");
});
test("los códigos no tienen letras confusas y se leen igual con minúsculas o espacios", () => {
  assert.match(nuevoCodigo(azar), new RegExp(`^[${LETRAS}]{6}$`));
  assert.doesNotMatch(LETRAS, /[O0IL1]/);
  assert.equal(limpiarCodigo(" k7m-4px "), "K7M4PX");
  assert.equal(limpiarCodigo("#K7M4PX"), "K7M4PX");
  assert.equal(limpiarCodigo(null), "");
});
test("al guardar se descarta lo vacío y se avisa dónde falta algo", () => {
  const base = { title: " Módulo 1 ", minutes: "30", ask: "", materialId: "", questions: [{ texto: " ¿? ", opciones: ["", "No", "", " Sí "], correcta: 3 }, { texto: "", opciones: ["", ""], correcta: -1 }] };
  assert.deepEqual(revisarExamen(base).examen, { title: "Módulo 1", minutes: 30, ask: null, materialId: null, questions: [{ texto: "¿?", opciones: ["No", "Sí"], correcta: 1 }] });
  const con = (c) => revisarExamen({ ...base, ...c }).error, q = (c) => con({ questions: [base.questions[0], { texto: "x", opciones: ["a", "b"], correcta: 0, ...c }] });
  assert.match(con({ title: " " }), /título/);
  for (const minutes of ["0", "301", "", "1.5"]) assert.match(con({ minutes }), /minutos/);
  assert.match(con({ ask: "2" }), /hasta 1\./);
  assert.match(con({ questions: [] }), /al menos una/);
  assert.match(q({ correcta: -1 }), /Pregunta 2: marcá/);
  assert.match(q({ texto: "" }), /Pregunta 2: falta/);
  assert.match(q({ opciones: ["a", ""] }), /Pregunta 2: .*dos opciones/);
  assert.match(q({ opciones: ["a", "A"] }), /iguales/);
  assert.match(revisarExamen(null).error, /dato/);
});
