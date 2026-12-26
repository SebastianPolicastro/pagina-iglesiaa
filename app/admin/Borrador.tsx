"use client";
import { useEffect, useRef, useState } from "react";

const PREFIJO = "borrador:";
type Campo = HTMLInputElement | HTMLTextAreaElement;
const campos = (form: HTMLFormElement) => Array.from(form.querySelectorAll<Campo>("input:not([type=hidden],[type=file],[type=radio],[type=checkbox]),textarea")).filter(c => c.name);
// El navegador puede tener el almacenamiento bloqueado: en ese caso no hay borrador, pero todo lo demás sigue andando.
const intentar = <T,>(f: () => T) => { try { return f(); } catch { return null; } };

// Guarda en este dispositivo lo que se va escribiendo. Si la sesión venció o el servidor rechazó un dato, el texto vuelve a aparecer.
export default function Borrador({ clave }: { clave: string }) {
  const marca = useRef<HTMLDivElement>(null), originales = useRef<string[]>([]);
  const [recuperado, setRecuperado] = useState(false);
  useEffect(() => {
    const form = marca.current?.closest("form");
    if (!form) return;
    const lista = campos(form);
    originales.current = lista.map(c => c.value);
    const guardado = intentar(() => JSON.parse(localStorage.getItem(PREFIJO + clave) ?? "null") as Record<string, string> | null);
    if (guardado && lista.some(c => typeof guardado[c.name] === "string" && guardado[c.name] !== c.value)) {
      for (const c of lista) if (typeof guardado[c.name] === "string") c.value = guardado[c.name];
      setRecuperado(true);
    }
    const guardar = () => { intentar(() => localStorage.setItem(PREFIJO + clave, JSON.stringify(Object.fromEntries(campos(form).map(c => [c.name, c.value]))))); };
    form.addEventListener("input", guardar);
    return () => form.removeEventListener("input", guardar);
  }, [clave]);
  const descartar = () => {
    intentar(() => localStorage.removeItem(PREFIJO + clave));
    const form = marca.current?.closest("form");
    if (form) campos(form).forEach((c, i) => { c.value = originales.current[i] ?? ""; });
    setRecuperado(false);
  };
  return <div ref={marca} role="status" className={recuperado ? "aviso listo" : undefined}>
    {recuperado && <><span>Recuperamos lo que habías escrito sin guardar.</span><button className="btn texto" type="button" onClick={descartar}>Descartar</button></>}</div>;
}

// Va en la página a la que se llega después de guardar bien: los borradores ya no hacen falta.
export function OlvidarBorradores() {
  useEffect(() => { intentar(() => Object.keys(localStorage).filter(k => k.startsWith(PREFIJO)).forEach(k => localStorage.removeItem(k))); }, []);
  return null;
}
