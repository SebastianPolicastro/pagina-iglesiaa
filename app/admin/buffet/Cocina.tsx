"use client";
import { cambioDe, porPreparar, unidades } from "@/lib/cocina.mjs";
import { Vacio } from "@/app/ui/Mensajes";
import type { Pedido } from "./tipos";

export type Cambio = ReturnType<typeof cambioDe>;
type Renglon = Pedido["lines"][number];

// Una sola lista: cuánto falta de cada comida y para quién es. Un toque en "Listo" y deja de contar.
export default function Cocina({ pedidos, ocupados, marcar }: { pedidos: Pedido[]; ocupados: string[]; marcar: (cambios: Cambio[], texto: string) => void }) {
  const faltan = porPreparar(pedidos), activos = pedidos.filter(p => !p.anulado && !p.entregado);
  const listos = activos.flatMap(p => p.lines.map(l => ({ p, l, n: unidades(p, l).paraEntregar }))).filter(x => x.n);
  const tocar = (en: { pedido: Pedido; renglon: Renglon }[], listo: boolean, que: string) => marcar(en.map(x => cambioDe(x.pedido, x.renglon, listo)), `${que}: ${listo ? "listo" : "vuelve a prepararse"}`);
  const ocupado = (en: { pedido: Pedido }[]) => en.some(x => ocupados.includes(x.pedido.id));

  return <div className="cocina">
    {!faltan.length && <Vacio titulo="No hay nada por preparar."><p>Los pedidos nuevos aparecen acá solos.</p></Vacio>}
    <ul className="cocina-lista">{faltan.map(t => <li key={t.itemId}>
      <div className="cocina-comida"><b>{t.pendientes}</b><h3>{t.name}</h3>
        {t.en.length > 1 && <button type="button" className="btn texto" disabled={ocupado(t.en)} onClick={() => tocar(t.en, true, `${t.pendientes} ${t.name}`)} aria-label={`Listo todo: ${t.pendientes} ${t.name}`}>Listo todo</button>}</div>
      <ul className="cocina-detalle">{t.en.map(x => <li key={x.pedido.id}>
        <p><b>{x.pendientes}</b><span>{x.pedido.name}{x.renglon.note && <em>{x.renglon.note}</em>}{x.pedido.note && <em>Todo el pedido: {x.pedido.note}</em>}</span></p>
        <button type="button" className="estado" disabled={ocupado([x])} onClick={() => tocar([x], true, `${t.name} de ${x.pedido.name}`)} aria-label={`Listo ${t.name} de ${x.pedido.name}`}>Listo</button></li>)}</ul>
    </li>)}</ul>

    {listos.length > 0 && <details className="cocina-listos"><summary>Listo para entregar: {listos.reduce((s, x) => s + x.n, 0)}</summary><ul>{listos.map(({ p, l, n }) => <li key={`${p.id} ${l.itemId}`}><span><b>{n}</b> {l.name}<small>{p.name}</small></span>
      <button type="button" className="btn texto" disabled={ocupados.includes(p.id)} onClick={() => tocar([{ pedido: p, renglon: l }], false, `${l.name} de ${p.name}`)} aria-label={`Todavía no está listo: ${l.name} de ${p.name}`}>Todavía no</button></li>)}</ul></details>}
  </div>;
}
