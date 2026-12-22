"use client";
import { useState } from "react";
import Icono from "../ui/Icono";
const MAXIMO = 5;

// Links de los exámenes de un material, usado al subir y al editar.
export default function Examenes({ actuales = [] }: { actuales?: string[] }) {
  const [campos, setCampos] = useState(() => (actuales.length ? actuales : [""]).map((url, id) => ({ id, url, nuevo: false })));
  const varios = campos.length > 1;
  return <fieldset className="examenes"><legend>{varios ? "Exámenes" : "Examen"} en Google Forms (opcional)</legend>
    {campos.map(({ id, url, nuevo }, i) => <div className="examen-campo" key={id}>
      {varios && <label htmlFor={`examen-${id}`}>Examen {i + 1}</label>}
      <input id={`examen-${id}`} type="url" name="formUrl" defaultValue={url} autoFocus={nuevo} maxLength={2048} placeholder="https://forms.gle/…" aria-label={varios ? undefined : "Link del examen"}
        pattern="https://(forms\.gle/|docs\.google\.com/forms/).*" title="Pegá el link de Google Forms" />
      {varios && <button className="btn texto quitar" type="button" aria-label={`Quitar el examen ${i + 1}`} onClick={() => setCampos(campos.filter(c => c.id !== id))}>Quitar</button>}</div>)}
    {campos.length < MAXIMO && <button className="btn linea chico" type="button" onClick={() => setCampos([...campos, { id: Math.max(...campos.map(c => c.id)) + 1, url: "", nuevo: true }])}><Icono nombre="mas" />Agregar otro examen</button>}
  </fieldset>;
}
