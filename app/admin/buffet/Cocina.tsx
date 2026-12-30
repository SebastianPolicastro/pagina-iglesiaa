"use client";
import { cambioDe, estaListo, porPreparar, unidades } from "@/lib/cocina.mjs";
import Icono from "@/app/ui/Icono";
import { Vacio } from "@/app/ui/Mensajes";
import type { Pedido } from "./tipos";

export type Cambio = ReturnType<typeof cambioDe>;
type Renglon = Pedido["lines"][number];

// Arriba, cuánto falta de cada comida. Abajo, el pedido de cada persona entero y en orden de llegada, para armarlo junto.
export default function Cocina({ pedidos, ocupados, marcar }: { pedidos: Pedido[]; ocupados: string[]; marcar: (cambios: Cambio[], texto: string) => void }) {
  const faltan = porPreparar(pedidos), activos = pedidos.filter(p => !p.anulado && !p.entregado), listos = activos.filter(estaListo);
  const tocar = (p: Pedido, lines: Renglon[], listo: boolean, que: string) => marcar(lines.map(l => cambioDe(p, l, listo)), `${que}: ${listo ? "listo" : "vuelve a prepararse"}`);
  const falta = (p: Pedido) => p.lines.filter(l => unidades(p, l).pendientes);

  return <div className="cocina">
    {faltan.length ? <div className="cocina-total"><h3>Falta preparar</h3><ul>{faltan.map(t => <li key={t.itemId}><b>{t.pendientes}</b> {t.name}</li>)}</ul></div>
      : <Vacio titulo="No hay nada por preparar."><p>Los pedidos nuevos aparecen acá solos.</p></Vacio>}
    <ul className="cocina-lista">{activos.filter(p => !estaListo(p)).map(p => <li key={p.id}>
      <div className="cocina-pedido"><h3><span>{p.number}</span> {p.name}</h3>
        {falta(p).length > 1 && <button type="button" className="estado lleno" disabled={ocupados.includes(p.id)} onClick={() => tocar(p, falta(p), true, `Pedido de ${p.name}`)} aria-label={`Listo todo el pedido de ${p.name}`}>Listo todo</button>}</div>
      <ul className="cocina-detalle">{p.lines.map(l => {
        const { pendientes, paraEntregar } = unidades(p, l), que = `${l.name} de ${p.name}`;
        // Lo que ya se llevó no va: solo lo que hay que preparar y lo que ya está listo de este pedido
        return pendientes + paraEntregar > 0 && <li key={l.itemId}>
          <p><b>{pendientes || paraEntregar}</b><span>{l.name}{l.note && <em>{l.note}</em>}</span></p>
          <button type="button" className="estado" aria-pressed={!pendientes} disabled={ocupados.includes(p.id)} onClick={() => tocar(p, [l], !!pendientes, que)} aria-label={`Listo ${que}`}>{!pendientes && <Icono nombre="listo" />}Listo</button></li>;
      })}</ul>
      {p.note && <p className="pedido-nota">Todo el pedido: {p.note}</p>}
    </li>)}</ul>

    {listos.length > 0 && <details className="cocina-listos"><summary>Pedidos listos para entregar: {listos.length}</summary><ul>{listos.map(p => <li key={p.id}><span>{p.name}<small>{p.lines.map(l => [unidades(p, l).paraEntregar, l.name] as const).filter(([n]) => n).map(([n, nombre]) => `${n} ${nombre}`).join(", ")}</small></span>
      <button type="button" className="btn texto" disabled={ocupados.includes(p.id)} onClick={() => tocar(p, p.lines, false, `Pedido de ${p.name}`)} aria-label={`Todavía no está listo el pedido de ${p.name}`}>Todavía no</button></li>)}</ul></details>}
  </div>;
}
