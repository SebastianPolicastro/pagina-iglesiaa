"use client";
import { useState } from "react";

// Los links de Google Forms que un material tenía de antes, para corregirlos o quitarlos. Los exámenes nuevos se crean en Gestión, en Exámenes.
export default function Examenes({ actuales }: { actuales: string[] }) {
  const [campos, setCampos] = useState(() => actuales.map((url, id) => ({ id, url })));
  if (!campos.length) return null;
  return <fieldset className="examenes"><legend>{campos.length > 1 ? "Exámenes" : "Examen"} en Google Forms</legend>
    {campos.map(({ id, url }, i) => <div className="examen-campo" key={id}>
      <label htmlFor={`examen-${id}`}>{campos.length > 1 ? `Examen ${i + 1}` : "Link"}</label>
      <input id={`examen-${id}`} type="url" name="formUrl" defaultValue={url} maxLength={2048} pattern="https://(forms\.gle/|docs\.google\.com/forms/).*" title="Pegá el link de Google Forms" />
      <button className="btn texto quitar" type="button" aria-label={`Quitar el examen ${i + 1}`} onClick={() => setCampos(campos.filter(c => c.id !== id))}>Quitar</button></div>)}
  </fieldset>;
}
