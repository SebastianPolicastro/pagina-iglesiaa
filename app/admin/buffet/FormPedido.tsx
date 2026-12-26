"use client";
import { useState } from "react";
import { MAX_CANTIDAD, pesos, totalDe } from "@/lib/buffet.mjs";
import { Aviso } from "@/app/ui/Mensajes";
import { guardarPedido } from "./actions";
import type { Alimento, Pedido } from "./tipos";
import { useAccion } from "./usarAccion";

const PAGOS = [["", "Todavía no"], ["efectivo", "Efectivo"], ["transferencia", "Transferencia"]] as const;

export default function FormPedido({ dayId, items, pedido, alGuardar, alCancelar, alAnular }: { dayId: string; items: Alimento[]; pedido?: Pedido; alGuardar: () => void; alCancelar: () => void; alAnular?: () => void }) {
  const [id] = useState(() => pedido?.id ?? crypto.randomUUID());
  const [name, setName] = useState(pedido?.name ?? ""), [note, setNote] = useState(pedido?.note ?? ""), [pago, setPago] = useState("");
  const [cantidades, setCantidades] = useState<Record<string, number>>(() => Object.fromEntries(pedido?.lines.map(l => [l.itemId, l.quantity]) ?? []));
  const { guardando, error, hacer } = useAccion();
  // Lo que ya estaba en el pedido conserva su precio y se sigue viendo aunque se haya terminado.
  const opciones = items.map(i => ({ ...i, antes: pedido?.lines.find(l => l.itemId === i.id) })).filter(i => i.available || i.antes || cantidades[i.id])
    .map(i => ({ ...i, price: i.antes?.price ?? i.price, name: i.antes?.name ?? i.name, tope: i.available ? MAX_CANTIDAD : i.antes?.quantity ?? 0 }));
  const lines = opciones.filter(i => cantidades[i.id] > 0).map(i => ({ itemId: i.id, price: i.price, quantity: cantidades[i.id] }));
  const cambiar = (item: string, n: number) => setCantidades(c => ({ ...c, [item]: Math.max(0, n) }));
  const total = totalDe(lines), pagado = pedido ? pedido.paidCash + pedido.paidTransfer : 0, resta = total - pagado;
  return <form className="pedido-form" onSubmit={e => {
    e.preventDefault();
    hacer(() => guardarPedido({ id, dayId, name, note, pago, lines: lines.map(({ itemId, quantity }) => ({ itemId, quantity })) }), alGuardar);
  }}>
    <div className="pedido-form-cuerpo">
      <h2>{pedido ? `Pedido de ${pedido.name}` : "Nuevo pedido"}</h2>
      <div className="campo"><label htmlFor={`${id}-nombre`}>¿Para quién es?</label><input id={`${id}-nombre`} value={name} onChange={e => setName(e.target.value)} maxLength={80} pattern=".*\S.*" title="Escribí un nombre" autoComplete="off" autoCapitalize="words" enterKeyHint="done" required /></div>
      <ul className="elegir" aria-label="Alimentos">{opciones.map(i => {
        const n = cantidades[i.id] ?? 0;
        return <li key={i.id} className={n ? "elegido" : undefined}>
          {/* Tocar el nombre suma uno: es lo más rápido con una sola mano */}
          <button type="button" className="elegir-nombre" disabled={n >= i.tope} onClick={() => cambiar(i.id, n + 1)} aria-label={`Sumar ${i.name}`}><b>{i.name}</b><span>{pesos(i.price)}{!i.available && ", se terminó"}</span></button>
          {n > 0 && <><button type="button" className="paso" onClick={() => cambiar(i.id, n - 1)} aria-label={`Sacar ${i.name}`}>−</button><output aria-label={`Cantidad de ${i.name}`}>{n}</output></>}
          <button type="button" className="paso" disabled={n >= i.tope} onClick={() => cambiar(i.id, n + 1)} aria-label={`Agregar ${i.name}`}>+</button>
        </li>;
      })}</ul>
      <div className="campo"><label htmlFor={`${id}-nota`}>Aclaración (opcional)</label><input id={`${id}-nota`} value={note} onChange={e => setNote(e.target.value)} maxLength={200} placeholder="Sin tomate, para llevar…" autoComplete="off" /></div>
      {!pedido && <fieldset className="opciones"><legend>¿Ya pagó?</legend>{PAGOS.map(([v, n]) => <label key={v}><input type="radio" name={`${id}-pago`} checked={pago === v} onChange={() => setPago(v)} />{n}</label>)}</fieldset>}
      {alAnular && <button type="button" className="btn texto quitar" onClick={alAnular}>Anular este pedido</button>}
    </div>
    <div className="pedido-form-pie">
      {error && <Aviso tono="error">{error}</Aviso>}
      <p className="pedido-total" aria-live="polite"><span>Total</span><b>{pesos(total)}</b></p>
      {pagado > 0 && resta !== 0 && <p className="pedido-resta">Ya pagó {pesos(pagado)}. {resta > 0 ? <>Faltan <b>{pesos(resta)}</b></> : <>Hay que devolverle <b>{pesos(-resta)}</b></>}</p>}
      <div className="pedido-form-botones"><button type="button" className="btn linea" disabled={guardando} onClick={alCancelar}>Cancelar</button>
        <button className="btn" disabled={guardando || !lines.length}>{guardando ? "Guardando…" : pedido ? "Guardar cambios" : "Guardar pedido"}</button></div>
    </div>
  </form>;
}
