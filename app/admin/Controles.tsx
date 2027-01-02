"use client";
import { useId, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import Icono from "../ui/Icono";

type Props = { accion: (f: FormData) => void | Promise<void>; titulo: string; mensaje: string; className?: string; varios?: boolean; serie?: { accion: Props["accion"]; cuantos: number }; children: ReactNode; "aria-label"?: string };

// Pide confirmación antes de eliminar. Si el evento se repite, deja elegir entre ese solo y toda la serie. Vive dentro del formulario: el botón final envía con la acción indicada.
export function Confirmar({ accion, titulo, mensaje, className, varios = false, serie, children, "aria-label": etiqueta }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null), id = useId();
  const [cantidad, setCantidad] = useState(1);
  const { pending } = useFormStatus();
  const abrir = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (varios) setCantidad(e.currentTarget.form?.querySelectorAll("input[name=ids]:checked").length ?? 0);
    dialogo.current?.showModal();
  };
  return <>
    <button type="button" className={className} aria-label={etiqueta} disabled={pending} onClick={abrir}>{children}</button>
    <dialog ref={dialogo} className="dialogo" aria-labelledby={id}>
      {cantidad > 0
        ? <><h2 id={id}>{varios ? `¿Eliminar ${cantidad} ${cantidad === 1 ? "elemento" : "elementos"}?` : titulo}</h2><p>{mensaje}</p></>
        : <><h2 id={id}>No hay nada seleccionado</h2><p>Marcá primero los elementos que querés eliminar.</p></>}
      <div className="acciones">
        {cantidad > 0 && <button className="btn peligro" formAction={accion} onClick={() => dialogo.current?.close()}><Icono nombre="borrar" />{serie ? "Eliminar solo este" : "Eliminar"}</button>}
        {serie && <button className="btn peligro" formAction={serie.accion} onClick={() => dialogo.current?.close()}><Icono nombre="borrar" />Eliminar los {serie.cuantos}</button>}
        <button type="button" className="btn linea" autoFocus onClick={() => dialogo.current?.close()}>{cantidad > 0 ? "Cancelar" : "Entendido"}</button>
      </div>
    </dialog>
  </>;
}

export function Todos() {
  return <label className="todos"><input type="checkbox" onChange={e => {
    const c = e.currentTarget;
    c.form?.querySelectorAll<HTMLInputElement>("input[name=ids]").forEach(i => (i.checked = c.checked));
  }} /> Seleccionar todo</label>;
}
