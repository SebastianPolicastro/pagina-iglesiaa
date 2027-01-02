// En qué página quedó cada material, como texto para guardar en el teléfono: {"/pdf/x": 37}.
/** @param {string} texto @returns {Record<string, unknown>} */
const interpretar = (texto) => { try { const x = JSON.parse(texto); return x && typeof x === "object" && !Array.isArray(x) ? x : {}; } catch { return {}; } };
/** @param {string} texto @param {string} id @param {number} total @returns {number | null} */
export const dondeQuedo = (texto, id, total) => { const n = interpretar(texto)[id]; return typeof n === "number" && Number.isInteger(n) && n > 1 && n < total ? n : null; };
/** Al llegar a la última página lo terminó: la próxima vez empieza de nuevo. @param {string} texto @param {string} id @param {number} pagina @param {number} total */
export const recordar = (texto, id, pagina, total) => JSON.stringify({ ...interpretar(texto), [id]: pagina > 1 && pagina < total ? pagina : undefined });
