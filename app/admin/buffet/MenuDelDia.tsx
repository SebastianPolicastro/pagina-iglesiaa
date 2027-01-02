"use client";
import { useOptimistic, useRef, useState } from "react";
import { ESPECIAL, pesos } from "@/lib/buffet.mjs";
import { Aviso } from "@/app/ui/Mensajes";
import { guardarAlimento, marcarDisponible, quitarAlimento } from "./actions";
import type { AlimentoConStock } from "./tipos";
import { useAccion } from "./usarAccion";

function Campos({ item }: { item?: AlimentoConStock }) {
  const id = item?.id ?? "nuevo", [stock, setStock] = useState(String(item?.stock ?? ""));
  return <><div className="campo"><label htmlFor={`alimento-${id}`}>Alimento</label><input id={`alimento-${id}`} name="name" defaultValue={item?.name} maxLength={80} autoComplete="off" autoCapitalize="sentences" placeholder="Hamburguesa" required /></div>
    <div className="campo"><label htmlFor={`precio-${id}`}>Precio</label><input id={`precio-${id}`} name="price" defaultValue={item?.price} inputMode="numeric" maxLength={12} autoComplete="off" placeholder="3500" required /></div>
    <div className="campo stock"><label htmlFor={`stock-${id}`}>Stock (opcional)</label><div><input id={`stock-${id}`} name="stock" value={stock} onChange={e => setStock(e.target.value)} inputMode="numeric" maxLength={4} autoComplete="off" placeholder="Sin límite" aria-describedby={item?.van ? `van-${id}` : undefined} />
      <button type="button" className="btn linea" aria-pressed={stock === ESPECIAL} onClick={() => setStock(stock === ESPECIAL ? "" : ESPECIAL)}>Especial: {ESPECIAL}</button></div>
      {!!item?.van && <small id={`van-${id}`}>Contá también {item.van === 1 ? "la que ya se pidió" : `las ${item.van} que ya se pidieron`}.</small>}</div></>;
}

// `soloHay`: quien ayuda marca lo que se terminó, pero no cambia comidas ni precios.
export default function MenuDelDia({ dayId, items: guardados, soloHay }: { dayId: string; items: AlimentoConStock[]; soloHay: boolean }) {
  const [items, anticipar] = useOptimistic(guardados, (lista: AlimentoConStock[], c: { id: string; available: boolean }) => lista.map(i => i.id === c.id ? { ...i, ...c } : i));
  const [editando, setEditando] = useState("");
  const { guardando, error, hacer, limpiar } = useAccion();
  const nuevo = useRef<HTMLFormElement>(null), [cargados, setCargados] = useState(0);
  const enviar = (e: React.FormEvent<HTMLFormElement>, id: string | null, listo: () => void) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    hacer(() => guardarAlimento(dayId, id, String(f.get("name")), String(f.get("price")), String(f.get("stock"))), bien => { if (bien) listo(); });
  };
  return <div className={`buffet-menu${soloHay ? " solo-hay" : ""}`}>
    {soloHay ? error && <Aviso tono="error">{error}</Aviso> : <div><form ref={nuevo} className="formulario panel-form alimento-form" onSubmit={e => enviar(e, null, () => { nuevo.current?.reset(); setCargados(n => n + 1); nuevo.current?.querySelector("input")?.focus(); })}>
      <Campos key={cargados} /><button className="btn" disabled={guardando}>Agregar</button></form>
    {error && !editando && <Aviso tono="error">{error}</Aviso>}</div>}
    <div>{items.map(i => editando === i.id
      ? <form className="item alimento-form" key={i.id} onSubmit={e => enviar(e, i.id, () => setEditando(""))}><Campos item={i} />
        {error && <Aviso tono="error">{error}</Aviso>}
        <div className="acc"><button className="btn chico" disabled={guardando}>Guardar</button><button type="button" className="btn texto" onClick={() => { limpiar(); setEditando(""); }}>Cancelar</button>
          <button type="button" className="btn texto quitar" disabled={guardando} onClick={() => hacer(() => quitarAlimento(dayId, i.id))}>Quitar de la lista</button></div></form>
      : <div className={`item${i.available && i.quedan !== 0 ? "" : " agotado"}`} key={i.id}>
        <div className="info"><b>{i.name}</b><small>{pesos(i.price)}{!!i.quedan && `, ${i.quedan === 1 ? "queda 1" : `quedan ${i.quedan}`} de ${i.stock}`}</small></div>
        {/* Sin stock no hay nada que marcar: vuelve sola si se libera una, o al subir el stock en Editar */}
        {i.quedan === 0 ? <span className="sin-stock">Se terminó</span> : <button type="button" role="switch" aria-checked={i.available} className="hay" disabled={guardando} onClick={() => hacer(() => marcarDisponible(dayId, i.id, !i.available), undefined, () => anticipar({ id: i.id, available: !i.available }))} aria-label={`Hay ${i.name}`}><span>{i.available ? "Hay" : "Se terminó"}</span><i /></button>}
        {!soloHay && <button className="btn texto" onClick={() => { limpiar(); setEditando(i.id); }} aria-label={`Editar ${i.name}`}>Editar</button>}</div>)}
      {!items.length && <p className="suave">Todavía no cargaste ninguna comida.</p>}</div>
  </div>;
}
