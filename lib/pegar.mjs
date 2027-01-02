// Separa en preguntas un texto pegado de Word, WhatsApp o Google Forms. Nunca inventa cuál es la correcta: si no está marcada, o hay dos, la deja sin marcar.
/** @typedef {{ texto: string; marca: boolean; letra: string }} Opcion */
const NUMERO = /^(?:pregunta\s*(?:n[°º]\s*)?)?(\d{1,3})\s?(?:\.-|[.):°º-])\s*(?!\d)(.*)$/i, LETRA = /^\(?([a-h])(?:\)|[.:-](?=\s))\s*(.*)$/i, VINETA = /^(?:[-–•○●◦▪□☐◯·]|\*(?=\s)|[([]\s*[)\]])\s*(.+)$/;
const MARCA_ANTES = /^(?:[✓✔☑✅]\uFE0F?|[([]x[)\]]|\*)\s*/i, MARCA_DESPUES = /\s*(?:[✓✔☑✅]\uFE0F?|\*+|[([](?:es la )?(?:respuesta )?correct[ao][)\]]|[-–] ?correct[ao])$/i;
const RESPUESTA = /^(?:respuesta|rta|r)(?: correcta)?\.?\s?:\s*(.+)$/i, CLAVE = /^(?:respuestas|claves?|soluciones)(?: correctas)?\s*[:.]?\s*(.*)$/i;
const SOBRA = /^(?:\*|\d+ puntos?|\d+\/\d+|obligatori[ao]|borrar selección|marca solo un óvalo\.?|selecciona una:?)$/i;

// "a) uno b) dos" en un solo renglón: se corta donde las letras siguen en orden.
/** @param {string} linea */
function cortar(linea) {
  const partes = [];
  let desde = 0, sigue = 97;
  for (const m of linea.matchAll(/(?<=^|\s)\*?\(?([a-h])[).]\s/gi)) if (m[1].toLowerCase().charCodeAt(0) === sigue) { if (m.index > desde) partes.push(linea.slice(desde, m.index).trim()); desde = m.index; sigue++; }
  return sigue < 99 ? [linea] : [...partes, linea.slice(desde).trim()];
}
/** @param {string} linea @returns {Opcion | null} */
function opcionDe(linea) {
  const marcada = MARCA_ANTES.test(linea), resto = linea.replace(MARCA_ANTES, ""), l = LETRA.exec(resto), v = l ? null : VINETA.exec(linea);
  if (!l && !v && !marcada) return null;
  const crudo = l ? l[2] : v && !marcada ? v[1] : resto;
  return { texto: crudo, marca: marcada, letra: l ? l[1].toLowerCase() : "" };
}

/** @param {string} pegado @returns {import("./examen.mjs").Pregunta[]} */
export function separarPreguntas(pegado) {
  const lineas = pegado.slice(0, 200_000).split(/\r\n?|\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter((l) => !SOBRA.test(l));
  // Las respuestas todas juntas al final: "1) b, 2) a"
  /** @type {Map<number, string>} */
  const claves = new Map(), donde = lineas.findLastIndex((l) => CLAVE.test(l));
  if (donde > 0) {
    const pares = [...[CLAVE.exec(lineas[donde])?.[1], ...lineas.slice(donde + 1)].join(" ").matchAll(/(\d{1,3})\s?[.):=-]*\s?\(?([a-h])\b/gi)];
    if (pares.length) { for (const [, n, l] of pares) claves.set(Number(n), l.toLowerCase()); lineas.length = donde; }
  }
  const renglones = lineas.flatMap(cortar), numeradas = renglones.some((l) => NUMERO.test(l)), conMarcas = renglones.some((l) => LETRA.test(l) || VINETA.test(l));
  /** @type {{ numero: number; lineas: string[]; opciones: Opcion[]; respuesta: string }[]} */
  const grupos = [];
  let vacia = true;
  const nueva = (/** @type {string} */ texto, numero = grupos.length + 1) => grupos.push({ numero, lineas: texto ? [texto] : [], opciones: [], respuesta: "" });
  for (const l of renglones) {
    if (!l) { vacia = true; continue; }
    const g = grupos.at(-1), n = NUMERO.exec(l), o = n ? null : opcionDe(l), r = RESPUESTA.exec(l);
    if (n && (!g || Number(n[1]) > g.numero || Number(n[1]) === 1)) nueva(n[2], Number(n[1]));
    else if (r && g) g.respuesta = r[1];
    else if (o && g) g.opciones.push(o);
    else if (!g) nueva(l);
    // Sin números, otra pregunta empieza después de un renglón vacío o con "¿". Si la anterior es un solo renglón, lo que sigue son sus opciones.
    else if (!numeradas && (conMarcas ? g.opciones.length && (vacia || l.startsWith("¿")) : vacia && g.lineas.length > 1)) nueva(l);
    else { const ultima = g.opciones.at(-1); if (ultima) ultima.texto += ` ${l}`; else g.lineas.push(l); }
    vacia = false;
  }
  return grupos.map(({ numero, lineas: ls, opciones: os, respuesta }) => {
    let texto = ls.join(" "), opciones = os;
    // Opciones sin nada adelante: la pregunta llega hasta el signo de cierre o, si no tiene, es el primer renglón.
    if (!os.length && ls.length > 2) {
      const hasta = Math.max(0, ls.findIndex((l) => /[?:]\s?\*?$/.test(l)));
      if (ls.length - hasta > 2) { texto = ls.slice(0, hasta + 1).join(" "); opciones = ls.slice(hasta + 1).map((t) => ({ texto: t, marca: false, letra: "" })); }
    }
    opciones = opciones.map((o) => ({ ...o, marca: o.marca || MARCA_DESPUES.test(o.texto), texto: o.texto.replace(MARCA_DESPUES, "").trim() })).filter((o) => o.texto);
    const dicha = (claves.get(numero) ?? respuesta).trim().toLowerCase(), letra = /^\(?([a-h])(?:[).:-]|$)/.exec(dicha)?.[1];
    const igual = opciones.findIndex((o) => o.texto.toLowerCase() === dicha), marcadas = opciones.flatMap((o, i) => o.marca ? [i] : []);
    const correcta = igual >= 0 ? igual : letra && letra.charCodeAt(0) - 97 < opciones.length ? letra.charCodeAt(0) - 97 : marcadas.length === 1 ? marcadas[0] : -1;
    return { texto: texto.replace(/\s\*$/, ""), opciones: opciones.map((o) => o.texto), correcta };
  }).filter((p) => p.texto || p.opciones.length);
}
