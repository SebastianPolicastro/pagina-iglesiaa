"use client";
import { useState } from "react";
import { cambioDe, porPreparar, unidades } from "@/lib/cocina.mjs";
import { Vacio } from "@/app/ui/Mensajes";
import type { Pedido } from "./tipos";

export type Cambio = ReturnType<typeof cambioDe>;
type Renglon = Pedido["lines"][number];
type Que = Parameters<typeof cambioDe>[2];
const HECHO = { empezar: "en preparación", una: "una lista", listo: "listo", volver: "vuelve a prepararse" };

// Lo que falta preparar, contado por unidades. "Por comida" para cocinar todo junto; "Por pedido" para armar uno por uno.
export default function Cocina({ pedidos, ocupados, marcar }: { pedidos: Pedido[]; ocupados: string[]; marcar: (cambios: Cambio[], texto: string) => void }) {
  const [modo, setModo] = useState<"comida" | "pedido">("comida"), [abierto, setAbierto] = useState("");
  const activos = pedidos.filter(p => !p.anulado && !p.entregado), faltan = porPreparar(activos);
  const porPedido = activos.map(p => ({ p, lines: p.lines.filter(l => unidades(p, l).pendientes) })).filter(x => x.lines.length);
  const listos = activos.flatMap(p => p.lines.filter(l => unidades(p, l).paraEntregar).map(l => ({ p, l, n: unidades(p, l).paraEntregar })));

  const tocar = (en: { pedido: Pedido; renglon: Renglon }[], que: Que, quien: string) => marcar(en.map(({ pedido, renglon }) => cambioDe(pedido, renglon, que)), `${quien}: ${HECHO[que]}`);
  const ocupado = (en: { pedido: Pedido }[]) => en.some(x => ocupados.includes(x.pedido.id));
  // "Empezar" desaparece cuando ya está todo empezado. Se puede ir directo a "Listo".
  const botones = (en: { pedido: Pedido; renglon: Renglon }[], quien: string, varias = false) => <div className="cocina-botones">
    {en.some(x => unidades(x.pedido, x.renglon).sinEmpezar) && <button type="button" className="estado" disabled={ocupado(en)} onClick={() => tocar(en, "empezar", quien)} aria-label={`Empezar ${quien}`}>Empezar</button>}
    {varias && <button type="button" className="estado" disabled={ocupado(en)} onClick={() => tocar(en, "una", quien)} aria-label={`Listo 1 de ${quien}`}>Listo 1</button>}
    <button type="button" className="estado lleno" disabled={ocupado(en)} onClick={() => tocar(en, "listo", quien)} aria-label={`Listo ${quien}`}>{varias ? "Listo todo" : "Listo"}</button></div>;
  const avance = (sinEmpezar: number, enPreparacion: number) => enPreparacion ? sinEmpezar ? `${enPreparacion} en preparación, ${sinEmpezar} sin empezar` : "En preparación" : "Sin empezar";

  return <div className="cocina">
    <div className="buffet-filtros">
      <div className="chips" role="group" aria-label="Cómo ver lo que falta">{([["comida", "Por comida"], ["pedido", "Por pedido"]] as const).map(([k, n]) => <button key={k} type="button" aria-pressed={modo === k} onClick={() => setModo(k)}>{n}</button>)}</div>
    </div>
    {!faltan.length && <Vacio titulo="No hay nada por preparar."><p>Los pedidos nuevos aparecen acá solos.</p></Vacio>}

    {modo === "comida" && <ul className="cocina-lista">{faltan.map(t => <li key={t.itemId}>
      <button type="button" className="cocina-comida" aria-expanded={abierto === t.itemId} onClick={() => setAbierto(a => a === t.itemId ? "" : t.itemId)}>
        <b>{t.pendientes}</b><span><strong>{t.name}</strong><small>{avance(t.sinEmpezar, t.enPreparacion)}</small>{abierto !== t.itemId && t.en.filter(x => x.renglon.note).map(x => <em key={x.pedido.id}>{x.pedido.name}: {x.renglon.note}</em>)}</span><i>{abierto === t.itemId ? "Cerrar" : t.en.length === 1 ? "1 pedido" : `${t.en.length} pedidos`}</i></button>
      {abierto === t.itemId && <><ul className="cocina-detalle">{t.en.map(x => <li key={x.pedido.id}>
        <p><b>{x.u.pendientes}</b><span>{x.pedido.name}<small>Pedido {x.pedido.number}, {x.pedido.hora}. {avance(x.u.sinEmpezar, x.u.enPreparacion)}</small>{x.renglon.note && <em>{x.renglon.note}</em>}{x.pedido.note && <em>Todo el pedido: {x.pedido.note}</em>}</span></p>
        {botones([x], `${t.name} de ${x.pedido.name}`, x.u.pendientes > 1)}</li>)}</ul>
        {t.en.length > 1 && <div className="cocina-todas"><p>Los {t.en.length} pedidos juntos</p>{botones(t.en, `${t.pendientes} ${t.name}`)}</div>}</>}
    </li>)}</ul>}

    {modo === "pedido" && <ul className="pedidos">{porPedido.map(({ p, lines }) => <li key={p.id}>
      <div className="pedido-cabeza"><h3><span>{p.number}</span> {p.name}</h3><small>{p.hora}</small></div>
      <ul className="pedido-lineas">{lines.map(l => { const u = unidades(p, l); return <li key={l.itemId}><b>{u.pendientes}</b><span>{l.name}{l.note && <em>{l.note}</em>}{u.enPreparacion > 0 && <small>{avance(u.sinEmpezar, u.enPreparacion).toLowerCase()}</small>}</span></li>; })}</ul>
      {p.note && <p className="pedido-nota">Todo el pedido: {p.note}</p>}
      {botones(lines.map(renglon => ({ pedido: p, renglon })), `Pedido de ${p.name}`)}</li>)}</ul>}

    {listos.length > 0 && <details className="cocina-listos"><summary>Listo para entregar: {listos.reduce((s, x) => s + x.n, 0)}</summary><ul>{listos.map(({ p, l, n }) => <li key={`${p.id} ${l.itemId}`}><span><b>{n}</b> {l.name}<small>{p.name}</small></span>
      <button type="button" className="btn texto" disabled={ocupados.includes(p.id)} onClick={() => tocar([{ pedido: p, renglon: l }], "volver", `${l.name} de ${p.name}`)} aria-label={`Todavía no está listo: ${l.name} de ${p.name}`}>Todavía no</button></li>)}</ul></details>}
  </div>;
}
