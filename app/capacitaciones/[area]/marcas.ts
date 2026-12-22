import { useSyncExternalStore } from "react";

// Lo que cada persona marcó: materiales leídos y exámenes enviados. Queda guardado solo en este dispositivo.
type Marca = { abierto?: boolean; hecho?: boolean };
const CLAVE = "examenes", CAMBIO = "examenes-cambio";
let memoria = "{}";
const leer = () => { try { return localStorage.getItem(CLAVE) ?? "{}"; } catch { return memoria; } };
const interpretar = (texto: string): Record<string, Marca> => { try { return JSON.parse(texto) ?? {}; } catch { return {}; } };
export const anotar = (id: string, marca: Marca) => {
  memoria = JSON.stringify({ ...interpretar(leer()), [id]: marca });
  try { localStorage.setItem(CLAVE, memoria); } catch { /* Sin almacenamiento, vale mientras la página esté abierta. */ }
  window.dispatchEvent(new Event(CAMBIO));
};
const escuchar = (avisar: () => void) => {
  window.addEventListener("storage", avisar); window.addEventListener(CAMBIO, avisar);
  return () => { window.removeEventListener("storage", avisar); window.removeEventListener(CAMBIO, avisar); };
};

export const useMarcas = () => interpretar(useSyncExternalStore(escuchar, leer, () => "{}"));
export const claveLeido = (id: string) => `leido ${id}`;
