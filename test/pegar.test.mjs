import test from "node:test";
import assert from "node:assert/strict";
import { separarPreguntas } from "../lib/pegar.mjs";

// Más corto de leer: "texto | opción | opción* " con la correcta marcada
const ver = (t) => separarPreguntas(t).map((p) => [p.texto, ...p.opciones.map((o, i) => o + (i === p.correcta ? "*" : ""))].join(" | "));
const casos = {
  "numeradas con letras": ["1. ¿Quién construyó el arca?\na) Moisés\nb) Noé\n\n2) ¿Cuántos evangelios hay?\nA. Tres\nB. Cuatro\nC. Cinco", ["¿Quién construyó el arca? | Moisés | Noé", "¿Cuántos evangelios hay? | Tres | Cuatro | Cinco"]],
  "la correcta marcada de distintas formas": ["1- Uno\na) x\nb) y *\n2- Dos\na) x (correcta)\nb) y\n3- Tres\n*a) x\nb) y\n4- Cuatro\n[ ] x\n[x] y\n5- Cinco\na) x\nb) y ✓\n6- Seis\na) x\nb) y\nRespuesta: b\n7- Siete\na) x\nb) y\nRespuesta correcta: a) x", ["Uno | x | y*", "Dos | x* | y", "Tres | x* | y", "Cuatro | x | y*", "Cinco | x | y*", "Seis | x | y*", "Siete | x* | y"]],
  "las respuestas todas juntas al final": ["Pregunta 1: Uno\na) x\nb) y\nPregunta 2: Dos\na) x\nb) y\n\nRespuestas:\n1) b, 2) a", ["Uno | x | y*", "Dos | x* | y"]],
  "las respuestas al final, una por renglón": ["1. Uno\na) x\nb) y\n2. Dos\na) x\nb) y\nRespuestas correctas\n1. B\n2. A", ["Uno | x | y*", "Dos | x* | y"]],
  "con viñetas, y el asterisco como viñeta no marca nada": ["1. Uno\n- x\n- y\n2. Dos\n• x\n• y\n3. Tres\n* x\n* y", ["Uno | x | y", "Dos | x | y", "Tres | x | y"]],
  "todo en un renglón": ["1. ¿Cuál es? a) uno b) dos c) tres\n2. Otra\na) uno b) dos", ["¿Cuál es? | uno | dos | tres", "Otra | uno | dos"]],
  "renglones cortados": ["1. ¿Qué dice el\nApóstol Pablo?\na) Que la fe viene\npor el oír\nb) Nada", ["¿Qué dice el Apóstol Pablo? | Que la fe viene por el oír | Nada"]],
  "como sale de Google Forms": ["¿Quién bautizó a Jesús? *\n1 punto\nPedro\nJuan\n\n¿Dónde nació? *\n1 punto\n\nBelén\nNazaret\nBorrar selección", ["¿Quién bautizó a Jesús? | Pedro | Juan", "¿Dónde nació? | Belén | Nazaret"]],
  "sin números, con letras": ["¿Uno?\na) x\nb) y\n¿Dos?\na) x\nb) y\n\nTres es\na) x\nb) y", ["¿Uno? | x | y", "¿Dos? | x | y", "Tres es | x | y"]],
  "numeradas, con las opciones sin nada adelante": ["1. ¿Uno?\nx\ny\n\n2. Dos\nx\ny", ["¿Uno? | x | y", "Dos | x | y"]],
  "una cita bíblica no es otra pregunta": ["1. ¿Qué dice\n1 Juan 4:8?\na) Dios es amor\nb) 3:16 es otro\n2. Dos\na) x\nb) y", ["¿Qué dice 1 Juan 4:8? | Dios es amor | 3:16 es otro", "Dos | x | y"]],
  "dos marcadas: no se adivina": ["1. Uno\na) x *\nb) y *", ["Uno | x | y"]],
  "una respuesta que empieza con a no es la opción a": ["1. Uno\na) x\nb) a los pobres\nRespuesta: a los pobres\n2. Dos\na) x\nb) y\nRespuesta: a otros", ["Uno | x | a los pobres*", "Dos | x | y"]],
  "nada": ["  \n\n", []],
};
for (const [nombre, [texto, esperado]] of Object.entries(casos)) {
  test(`pegar preguntas: ${nombre}`, () => assert.deepEqual(ver(texto), esperado));
  test(`pegar preguntas, desde Windows: ${nombre}`, () => assert.deepEqual(ver(texto.replaceAll("\n", "\r\n")), esperado));
}
test("una pregunta sin opciones queda para completar", () => assert.deepEqual(separarPreguntas("1. ¿Uno?"), [{ texto: "¿Uno?", opciones: [], correcta: -1 }]));
test("un texto enorme no traba la pantalla", () => { const antes = Date.now(); separarPreguntas("a) ".repeat(40_000) + " ".repeat(40_000)); assert.ok(Date.now() - antes < 1000); });
