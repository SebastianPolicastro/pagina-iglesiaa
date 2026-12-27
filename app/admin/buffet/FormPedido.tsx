"use client";
import { useEffect, useState } from "react";
import { llano, MAX_CANTIDAD, pesos, totalDe } from "@/lib/buffet.mjs";
import { Aviso } from "@/app/ui/Mensajes";
import { guardarPedido } from "./actions";
import type { Alimento, Pedido } from "./tipos";
import { useAccion } from "./usarAccion";

const PAGOS = [["", "Todavía no"], ["efectivo", "Efectivo"], ["transferencia", "Transferencia"]] as const;

// Un pedido nuevo a medio cargar queda en el teléfono: se recupera si la página se recarga o se va a otra aplicación.
type Borrador = { id: string; name: string; note: string; pago: string; cantidades: Record<string, number> };
const leer = (clave: string): Borrador | null => { try { return JSON.parse(sessionStorage.getItem(clave) ?? "null"); } catch { return null; } };
const anotar = (clave: string, b: Borrador | null) => { try { if (b) sessionStorage.setItem(clave, JSON.stringify(b)); else sessionStorage.removeItem(clave); } catch { /* sin lugar o bloqueado: se sigue sin borrador */ } };
export const hayBorrador = (dayId: string) => !!leer(`buffet-${dayId}`);

type Props = { dayId: string; items: Alimento[]; pedido?: Pedido; pedidos?: Pedido[]; alGuardar: (texto: string) => void; alCancelar: () => void; alAnular?: () => void; alAbrir?: (p: Pedido) => void };
export default function FormPedido({ dayId, items, pedido, pedidos = [], alGuardar, alCancelar, alAnular, alAbrir }: Props) {
  const clave = `buffet-${dayId}`, [previo] = useState(() => pedido ? null : leer(clave));
  const [id] = useState(() => pedido?.id ?? previo?.id ?? crypto.randomUUID());
  const [name, setName] = useState(pedido?.name ?? previo?.name ?? ""), [note, setNote] = useState(pedido?.note ?? previo?.note ?? ""), [pago, setPago] = useState(previo?.pago ?? "");
  const [cantidades, setCantidades] = useState<Record<string, number>>(() => previo?.cantidades ?? Object.fromEntries(pedido?.lines.map(l => [l.itemId, l.quantity]) ?? []));
  const { guardando, error, hacer } = useAccion();
  useEffect(() => { if (!pedido) anotar(clave, name.trim() || Object.values(cantidades).some(Boolean) ? { id, name, note, pago, cantidades } : null); }, [pedido, clave, id, name, note, pago, cantidades]);
  const yaTiene = llano(name) && !guardando ? pedidos.find(p => !p.anulado && p.id !== id && llano(p.name) === llano(name)) : undefined;
  const soltar = () => { if (!pedido) anotar(clave, null); };
  // Lo que ya estaba en el pedido conserva su precio y se sigue viendo aunque se haya terminado.
  const opciones = items.map(i => ({ ...i, antes: pedido?.lines.find(l => l.itemId === i.id) })).filter(i => i.available || i.antes || cantidades[i.id])
    .map(i => ({ ...i, price: i.antes?.price ?? i.price, name: i.antes?.name ?? i.name, tope: i.available ? MAX_CANTIDAD : i.antes?.quantity ?? 0 }));
  const lines = opciones.filter(i => cantidades[i.id] > 0).map(i => ({ itemId: i.id, price: i.price, quantity: cantidades[i.id] }));
  const cambiar = (item: string, n: number) => setCantidades(c => ({ ...c, [item]: Math.max(0, n) }));
  const total = totalDe(lines), pagado = pedido ? pedido.paidCash + pedido.paidTransfer : 0, resta = total - pagado;
  return <form className="pedido-form" onKeyDown={e => {
    // El “Listo” del teclado solo lo esconde: guardar es siempre con el botón.
    if (e.key === "Enter" && e.target instanceof HTMLInputElement && e.target.type === "text") { e.preventDefault(); e.target.blur(); }
  }} onSubmit={e => {
    e.preventDefault();
    hacer(() => guardarPedido({ id, dayId, name, note, pago, lines: lines.map(({ itemId, quantity }) => ({ itemId, quantity })), antes: pedido?.lines.map(({ itemId, quantity }) => ({ itemId, quantity })) }), bien => { if (bien) { soltar(); alGuardar(`${name.trim()}: ${pesos(total)}, guardado.`); } });
  }}>
    <div className="pedido-form-cuerpo">
      <h2>{pedido ? `Pedido de ${pedido.name}` : "Nuevo pedido"}</h2>
      <div className="campo"><label htmlFor={`${id}-nombre`}>¿Para quién es?</label><input id={`${id}-nombre`} value={name} onChange={e => setName(e.target.value)} maxLength={80} pattern=".*\S.*" title="Escribí un nombre" autoComplete="off" autoCapitalize="words" enterKeyHint="done" required />
        {yaTiene && <p className="ya-tiene"><span>{yaTiene.name} ya tiene el pedido {yaTiene.number}.</span><button type="button" className="btn texto" onClick={() => { soltar(); alAbrir?.(yaTiene); }}>Sumar a ese</button></p>}</div>
      <ul className="elegir" aria-label="Alimentos">{opciones.map(i => {
        const n = cantidades[i.id] ?? 0;
        return <li key={i.id} className={n ? "elegido" : undefined}>
          {/* Tocar el nombre suma uno: es lo más rápido con una sola mano */}
          <button type="button" className="elegir-nombre" disabled={n >= i.tope} onClick={() => cambiar(i.id, n + 1)} aria-label={`Sumar ${i.name}`}><b>{i.name}</b><span>{pesos(i.price)}{!i.available && ", se terminó"}</span></button>
          {n > 0 && <><button type="button" className="paso" onClick={() => cambiar(i.id, n - 1)} aria-label={`Sacar ${i.name}`}>−</button><output aria-label={`Cantidad de ${i.name}`}>{n}</output></>}
          <button type="button" className="paso" disabled={n >= i.tope} onClick={() => cambiar(i.id, n + 1)} aria-label={`Agregar ${i.name}`}>+</button>
        </li>;
      })}</ul>
      <div className="campo"><label htmlFor={`${id}-nota`}>Aclaración (opcional)</label><input id={`${id}-nota`} value={note} onChange={e => setNote(e.target.value)} maxLength={200} placeholder="Sin tomate, para llevar…" autoComplete="off" enterKeyHint="done" /></div>
      {!pedido && <fieldset className="opciones"><legend>¿Ya pagó?</legend>{PAGOS.map(([v, n]) => <label key={v}><input type="radio" name={`${id}-pago`} checked={pago === v} onChange={() => setPago(v)} />{n}</label>)}</fieldset>}
      {alAnular && <button type="button" className="btn texto quitar" onClick={alAnular}>Anular este pedido</button>}
    </div>
    <div className="pedido-form-pie">
      {error && <Aviso tono="error">{error}</Aviso>}
      <p className="pedido-total" aria-live="polite">{lines.length ? <><span>Total</span><b>{pesos(total)}</b></> : <span>Tocá lo que pidió para sumarlo.</span>}</p>
      {pagado > 0 && resta !== 0 && <p className="pedido-resta">Ya pagó {pesos(pagado)}. {resta > 0 ? <>Faltan <b>{pesos(resta)}</b></> : <>Hay que devolverle <b>{pesos(-resta)}</b></>}</p>}
      <div className="pedido-form-botones"><button type="button" className="btn linea" disabled={guardando} onClick={() => { soltar(); alCancelar(); }}>Cancelar</button>
        <button className="btn" disabled={guardando || !lines.length}>{guardando ? "Guardando…" : pedido ? "Guardar cambios" : "Guardar pedido"}</button></div>
    </div>
  </form>;
}
