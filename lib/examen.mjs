// Reglas de los exámenes que comparten la pantalla y el servidor.
import { z } from "zod";

/** @typedef {{ texto: string; opciones: string[]; correcta: number }} Pregunta */
/** @typedef {{ title: string; minutes: number; ask: number | null; materialId: string | null; questions: Pregunta[] }} DatosExamen */
/** @typedef {{ startedAt: Date | null; deadline: Date | null; finishedAt: Date | null }} Tiempos */

export const MAX_OPCIONES = 6, MAX_PREGUNTAS = 100, MAX_CODIGOS = 50;
// Sin letras ni números que se confundan al leerlos: O y 0, I, L y 1.
export const LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", LARGO = 6;
/** @param {(hasta: number) => number} azar un entero desde 0, sin llegar a `hasta` */
export const nuevoCodigo = (azar) => Array.from({ length: LARGO }, () => LETRAS[azar(LETRAS.length)]).join("");
/** Da igual con minúsculas, espacios o guiones. @param {unknown} v */
export const limpiarCodigo = (v) => typeof v === "string" ? v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20) : "";

/** @template T @param {readonly T[]} lista @param {(hasta: number) => number} azar @returns {T[]} */
export function mezclar(lista, azar) {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) { const j = azar(i + 1); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}
// "Todas las anteriores" y parecidas solo tienen sentido al final.
const vaAlFinal = (/** @type {string} */ o) => /^(todas|ninguna|ninguno)\b.*\b(anteriores|opciones|respuestas)\b/i.test(o);
/** Las preguntas que le tocan a una persona, en su orden. @param {Pregunta[]} preguntas @param {number | null} cuantas @param {(hasta: number) => number} azar @returns {Pregunta[]} */
export const armar = (preguntas, cuantas, azar) => mezclar(preguntas, azar).slice(0, cuantas ?? preguntas.length).map(({ texto, opciones, correcta }) => {
  const indices = opciones.map((_, i) => i), fijas = indices.filter((i) => vaAlFinal(opciones[i]));
  const orden = [...mezclar(indices.filter((i) => !fijas.includes(i)), azar), ...fijas];
  return { texto, opciones: orden.map((i) => opciones[i]), correcta: orden.indexOf(correcta) };
});

/** @param {Pregunta[]} preguntas @param {number[]} respuestas */
export const aciertos = (preguntas, respuestas) => preguntas.filter((p, i) => respuestas[i] === p.correcta).length;
/** @param {unknown} v @param {Pregunta[]} preguntas @returns {v is number[]} */
export const respuestasValidas = (v, preguntas) => Array.isArray(v) && v.length === preguntas.length && v.every((r, i) => Number.isInteger(r) && r >= -1 && r < preguntas[i].opciones.length);

// Un margen para que llegue lo último que se marcó, aunque la señal sea mala.
export const MARGEN = 15_000;
/** @param {Tiempos} t @returns {"sin empezar" | "rindiendo" | "terminado"} */
export const estadoDe = (t, ahora = Date.now()) => !t.startedAt || !t.deadline ? "sin empezar" : t.finishedAt || ahora > t.deadline.getTime() + MARGEN ? "terminado" : "rindiendo";

const entero = (/** @type {number} */ max) => z.string().trim().regex(/^\d{1,4}$/).transform(Number).pipe(z.number().min(1).max(max));
const forma = z.object({
  title: z.string().max(1000), minutes: z.string().max(20), ask: z.string().max(20), materialId: z.string().regex(/^[\w-]{0,64}$/),
  questions: z.array(z.object({ texto: z.string().max(5000), opciones: z.array(z.string().max(5000)).max(MAX_OPCIONES), correcta: z.number().int().min(-1).max(MAX_OPCIONES) })).max(MAX_PREGUNTAS),
});
/** Revisa lo que se escribió en Gestión. Descarta lo que quedó en blanco y, si falta algo, dice dónde. @param {unknown} datos @returns {{ error: string } | { examen: DatosExamen }} */
export function revisarExamen(datos) {
  const r = forma.safeParse(datos);
  if (!r.success) return { error: "Hay un dato que no se puede guardar. Revisá el examen." };
  const d = r.data, title = d.title.trim();
  if (!title || title.length > 160) return { error: "Escribí el título del examen, de hasta 160 letras." };
  const minutes = entero(300).safeParse(d.minutes);
  if (!minutes.success) return { error: "El tiempo va en minutos, de 1 a 300." };
  const questions = [];
  for (const [i, p] of d.questions.entries()) {
    const texto = p.texto.trim(), opciones = p.opciones.map((o) => o.trim()), llenas = opciones.filter(Boolean), en = `Pregunta ${i + 1}: `;
    if (!texto && !llenas.length) continue;
    if (!texto) return { error: `${en}falta escribirla.` };
    if (texto.length > 500 || llenas.some((o) => o.length > 300)) return { error: `${en}el texto es demasiado largo.` };
    if (llenas.length < 2) return { error: `${en}necesita al menos dos opciones.` };
    if (new Set(llenas.map((o) => o.toLowerCase())).size < llenas.length) return { error: `${en}hay dos opciones iguales.` };
    if (!opciones[p.correcta]) return { error: `${en}marcá cuál es la correcta.` };
    questions.push({ texto, opciones: llenas, correcta: llenas.indexOf(opciones[p.correcta]) });
  }
  if (!questions.length) return { error: "Cargá al menos una pregunta." };
  const ask = d.ask.trim() ? entero(questions.length).safeParse(d.ask) : null;
  if (ask && !ask.success) return { error: `Cargaste ${questions.length} ${questions.length === 1 ? "pregunta" : "preguntas"}: a cada persona le pueden tocar hasta ${questions.length}.` };
  return { examen: { title, minutes: minutes.data, ask: ask && ask.data !== questions.length ? (ask.data ?? null) : null, materialId: d.materialId || null, questions } };
}
