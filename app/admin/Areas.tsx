import { AREAS } from "@/lib/areas";

// Selector de destinatarios del material, usado al subir y al editar.
export default function Areas({ actual }: { actual?: string }) {
  return <fieldset className="opciones"><legend>¿Para quién es?</legend>
    {AREAS.map(a => <label key={a.id}><input type="radio" name="area" value={a.id} defaultChecked={actual === a.id} required />{a.nombre}</label>)}</fieldset>;
}
