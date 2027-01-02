"use client";
import { Fragment, useEffect, useRef, useState } from "react";
import { parte } from "@/lib/fechas";
import { fechasDe, MAX_FECHAS, MAX_MESES, opcionesDelMes } from "@/lib/repetir.mjs";
import Icono from "../ui/Icono";

const SIEMPRE = 3, campoDe = (i: number) => `fecha${i}`;
const leer = (form: HTMLFormElement) => { const f = new FormData(form), v = (k: string) => String(f.get(k) ?? ""); return { inicio: v("start"), repite: v("repite"), cada: v("cada"), veces: Number(v("veces")), otras: Array.from({ length: MAX_FECHAS - 1 }, (_, i) => v(campoDe(i))) }; };

// Si el evento se repite, cuándo. Antes de guardar se ven todas las fechas. Qué campos aparecen lo decide la hoja de estilos: sin JavaScript también anda.
export default function Repetir() {
  const caja = useRef<HTMLDivElement>(null), [datos, setDatos] = useState<ReturnType<typeof leer> | null>(null), [cuantos, setCuantos] = useState(SIEMPRE);
  useEffect(() => {
    const form = caja.current!.closest("form")!, mirar = () => setDatos(leer(form)), despues = () => requestAnimationFrame(mirar);
    despues();   // el borrador puede haber completado los campos
    form.addEventListener("input", mirar); form.addEventListener("click", despues);
    return () => { form.removeEventListener("input", mirar); form.removeEventListener("click", despues); };
  }, []);
  const fechas = datos?.repite ? fechasDe(datos) : null, cargadas = datos ? datos.otras.findLastIndex(Boolean) + 1 : 0, visibles = Math.max(cuantos, cargadas);
  return <div className="repetir" ref={caja}>
    <div className="campo"><label htmlFor="evento-repite">¿Se repite?</label><select id="evento-repite" name="repite"><option value="">Una vez</option><option value="mes">Todos los meses</option><option value="fechas">Varias fechas</option></select></div>
    <div className="repetir-mes">
      <div className="campo"><label htmlFor="evento-cada">Cada mes</label><select id="evento-cada" name="cada">{opcionesDelMes(datos?.inicio ?? "").map(([v, t]) => <option value={v} key={v}>{t}</option>)}</select></div>
      <div className="campo"><label htmlFor="evento-veces">Durante</label><select id="evento-veces" name="veces" defaultValue="6">{Array.from({ length: MAX_MESES - 1 }, (_, i) => <option value={i + 2} key={i}>{i + 2} meses</option>)}</select></div>
    </div>
    <fieldset className="opciones repetir-fechas"><legend>Otras fechas, a la misma hora</legend>
      {Array.from({ length: MAX_FECHAS - 1 }, (_, i) => <input type="date" name={campoDe(i)} key={i} hidden={i >= visibles} aria-label={`Otra fecha, ${i + 1}`} />)}
      {visibles < MAX_FECHAS - 1 && <button type="button" className="btn linea chico" onClick={() => setCuantos(visibles + 1)}><Icono nombre="mas" />Agregar otra fecha</button>}</fieldset>
    <p className="repetir-lista" role="status">{fechas && fechas.length > 1 && <><b>Se cargan {fechas.length} eventos:</b> {fechas.map(f => <Fragment key={f}><span className="junto">{parte(new Date(`${f}:00-03:00`), { weekday: "short", day: "numeric", month: "short", ...(f.slice(0, 4) !== fechas[0].slice(0, 4) && { year: "numeric" }) }).replace(",", "")}{f !== fechas.at(-1) && ","}</span> </Fragment>)}</>}</p>
  </div>;
}
