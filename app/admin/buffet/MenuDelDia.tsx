"use client";
import { useOptimistic, useRef, useState } from "react";
import { pesos } from "@/lib/buffet.mjs";
import { LUGARES } from "@/lib/cocina.mjs";
import { Aviso } from "@/app/ui/Mensajes";
import { guardarAlimento, marcarDisponible, quitarAlimento } from "./actions";
import type { Alimento } from "./tipos";
import { useAccion } from "./usarAccion";

function Campos({ item }: { item?: Alimento }) {
  const id = item?.id ?? "nuevo";
  return <><div className="campo"><label htmlFor={`alimento-${id}`}>Alimento</label><input id={`alimento-${id}`} name="name" defaultValue={item?.name} maxLength={80} autoComplete="off" autoCapitalize="sentences" placeholder="Hamburguesa" required /></div>
    <div className="campo"><label htmlFor={`precio-${id}`}>Precio</label><input id={`precio-${id}`} name="price" defaultValue={item?.price} inputMode="numeric" maxLength={12} autoComplete="off" placeholder="3500" required /></div>
    <div className="campo alimento-lugar"><label htmlFor={`lugar-${id}`}>¿Dónde se prepara?</label><select id={`lugar-${id}`} name="station" defaultValue={item?.station ?? "cocina"}>{LUGARES.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></div></>;
}

export default function MenuDelDia({ dayId, items: guardados }: { dayId: string; items: Alimento[] }) {
  const [items, anticipar] = useOptimistic(guardados, (lista: Alimento[], c: { id: string; available: boolean }) => lista.map(i => i.id === c.id ? { ...i, ...c } : i));
  const [editando, setEditando] = useState("");
  const { guardando, error, hacer } = useAccion();
  const nuevo = useRef<HTMLFormElement>(null);
  const enviar = (e: React.FormEvent<HTMLFormElement>, id: string | null, listo: () => void) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    hacer(() => guardarAlimento(dayId, id, String(f.get("name")), String(f.get("price")), String(f.get("station"))), bien => { if (bien) listo(); });
  };
  return <div className="buffet-menu">
    <div><form ref={nuevo} className="formulario panel-form alimento-form" onSubmit={e => enviar(e, null, () => { nuevo.current?.reset(); nuevo.current?.querySelector("input")?.focus(); })}>
      <Campos /><button className="btn" disabled={guardando}>Agregar</button></form>
    {error && <Aviso tono="error">{error}</Aviso>}</div>
    <div>{items.map(i => editando === i.id
      ? <form className="item alimento-form" key={i.id} onSubmit={e => enviar(e, i.id, () => setEditando(""))}><Campos item={i} />
        <div className="acc"><button className="btn chico" disabled={guardando}>Guardar</button><button type="button" className="btn texto" onClick={() => setEditando("")}>Cancelar</button>
          <button type="button" className="btn texto quitar" disabled={guardando} onClick={() => hacer(() => quitarAlimento(dayId, i.id))}>Quitar de la lista</button></div></form>
      : <div className={`item${i.available ? "" : " agotado"}`} key={i.id}>
        <div className="info"><b>{i.name}</b><small>{pesos(i.price)}</small></div>
        <button type="button" role="switch" aria-checked={i.available} className="hay" disabled={guardando} onClick={() => hacer(() => marcarDisponible(dayId, i.id, !i.available), undefined, () => anticipar({ id: i.id, available: !i.available }))} aria-label={`Hay ${i.name}`}><span>{i.available ? "Hay" : "Se terminó"}</span><i /></button>
        <button className="btn texto" onClick={() => setEditando(i.id)} aria-label={`Editar ${i.name}`}>Editar</button></div>)}
      {!items.length && <p className="suave">Todavía no cargaste ninguna comida.</p>}</div>
  </div>;
}
