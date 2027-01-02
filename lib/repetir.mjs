// En qué fechas cae un evento que se repite. Lo usan el formulario, para mostrarlas antes de guardar, y el servidor, para guardarlas.
export const MAX_FECHAS = 30, MAX_MESES = 12;
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], ORDEN = ["primer", "segundo", "tercer", "cuarto"];
const texto = (/** @type {Date} */ d) => d.toISOString().slice(0, 10), largo = (/** @type {number} */ a, /** @type {number} */ m) => new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
/** @param {string} dia */
const valida = (dia) => { const d = new Date(`${dia}T00:00:00Z`); return /^\d{4}-\d\d-\d\d$/.test(dia) && Number.isFinite(d.getTime()) && texto(d) === dia ? d : null; };

/** Cómo se puede repetir cada mes, dicho con la fecha elegida. Sin fecha, en general. @param {string} inicio @returns {[string, string][]} */
export function opcionesDelMes(inicio) {
  const d = valida(inicio.slice(0, 10));
  if (!d) return [["semana", "El mismo día de la semana (el segundo domingo)"], ["ultimo", "El último de ese día en el mes (el último domingo)"], ["dia", "El mismo número (el día 10)"]];
  const n = d.getUTCDate(), nombre = DIAS[d.getUTCDay()], orden = ORDEN[Math.ceil(n / 7) - 1];
  return [...(orden ? [["semana", `El ${orden} ${nombre}`]] : []), ...(n > largo(d.getUTCFullYear(), d.getUTCMonth()) - 7 ? [["ultimo", `El último ${nombre}`]] : []), ["dia", `El día ${n}`]].map(([v, t]) => [v, t]);
}
/** Todas las fechas, en orden y a la misma hora. Null si falta algo o no se entiende. @param {{ inicio: string; repite: string; cada?: string; veces?: number; otras?: string[] }} x @returns {string[] | null} */
export function fechasDe({ inicio, repite, cada = "", veces = 0, otras = [] }) {
  const [dia, hora] = inicio.split("T"), d = valida(dia);
  if (!d || !hora) return null;
  if (!repite) return [inicio];
  let dias = [dia];
  if (repite === "mes") {
    if (!["semana", "ultimo", "dia"].includes(cada) || !Number.isInteger(veces) || veces < 2 || veces > MAX_MESES) return null;
    const n = d.getUTCDate(), orden = Math.ceil(n / 7), ultimo = cada === "ultimo" || orden === 5;
    dias = Array.from({ length: veces }, (_, i) => {
      const primero = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + i, 1)), a = primero.getUTCFullYear(), m = primero.getUTCMonth(), total = largo(a, m);
      if (cada === "dia") return texto(new Date(Date.UTC(a, m, Math.min(n, total))));
      const desde = 1 + (d.getUTCDay() - primero.getUTCDay() + 7) % 7;
      return texto(new Date(Date.UTC(a, m, ultimo ? desde + 7 * Math.floor((total - desde) / 7) : desde + 7 * (orden - 1))));
    });
  } else if (repite === "fechas") {
    dias = [...new Set([dia, ...otras.filter(Boolean)])].sort();
    if (dias.length < 2 || dias.length > MAX_FECHAS || dias.some((x) => !valida(x))) return null;
  } else return null;
  return dias.map((x) => `${x}T${hora}`);
}
