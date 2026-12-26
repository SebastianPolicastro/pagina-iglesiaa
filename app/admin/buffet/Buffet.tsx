"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { pendiente, pesos, resumen, saldo } from "@/lib/buffet.mjs";
import Icono from "@/app/ui/Icono";
import { Aviso, Vacio } from "@/app/ui/Mensajes";
import { anularPedido, cerrarBuffet, marcarEntregado, marcarPago, reabrirBuffet } from "./actions";
import Cobrar from "./Cobrar";
import Dialogo from "./Dialogo";
import FormPedido from "./FormPedido";
import MenuDelDia from "./MenuDelDia";
import type { Dia, Pedido } from "./tipos";
import { useAccion } from "./usarAccion";

const CADA = 10_000, SIN_USO = 20 * 60_000;
const FILTROS = [
  ["pendientes", "Pendientes", pendiente],
  ["entregar", "Entregar", (p: Pedido) => !p.anulado && !p.entregado],
  ["cobrar", "Cobrar", (p: Pedido) => !p.anulado && saldo(p) !== 0],
  ["todos", "Todos", () => true],
] as const;
const VACIOS: Record<string, string> = { pendientes: "No queda nada pendiente.", entregar: "Está todo entregado.", cobrar: "Está todo cobrado.", todos: "Todavía no hay pedidos." };
const sinTildes = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// Trae los pedidos que cargan los demás. Se detiene si nadie usa la pantalla, para no dejar la base despierta toda la noche.
function useAlDia(activo: boolean) {
  const router = useRouter();
  useEffect(() => {
    if (!activo) return;
    let ultimo = Date.now();
    const uso = () => { const dormida = Date.now() - ultimo > SIN_USO; ultimo = Date.now(); if (dormida) router.refresh(); };
    const volver = () => { if (!document.hidden) { ultimo = Date.now(); router.refresh(); } };
    const reloj = setInterval(() => { if (!document.hidden && Date.now() - ultimo < SIN_USO) router.refresh(); }, CADA);
    addEventListener("pointerdown", uso); document.addEventListener("visibilitychange", volver);
    return () => { clearInterval(reloj); removeEventListener("pointerdown", uso); document.removeEventListener("visibilitychange", volver); };
  }, [activo, router]);
}

export default function Buffet({ dia }: { dia: Dia }) {
  const { pedidos, items, abierto } = dia;
  const [vista, setVista] = useState(abierto && !items.length ? "menu" : "pedidos");
  const [filtro, setFiltro] = useState<string>(abierto ? "pendientes" : "todos"), [buscar, setBuscar] = useState("");
  const [nuevo, setNuevo] = useState(false), [borrador, setBorrador] = useState(0);
  const [editar, setEditar] = useState<Pedido>(), [anular, setAnular] = useState<Pedido>(), [cobro, setCobro] = useState<Pedido>(), [cerrar, setCerrar] = useState(false);
  const [hecho, setHecho] = useState<{ texto: string; deshacer?: () => void }>();
  const { guardando, error, hacer, limpiar } = useAccion();
  useAlDia(abierto);
  useEffect(() => { if (!hecho) return; const t = setTimeout(() => setHecho(undefined), 7000); return () => clearTimeout(t); }, [hecho]);

  const r = resumen(pedidos), faltan = r.alimentos.filter(a => a.faltan), pasa = FILTROS.find(f => f[0] === filtro)![2], q = sinTildes(buscar.trim());
  const visibles = pedidos.filter(p => pasa(p) && (!q || sinTildes(p.name).includes(q) || String(p.number) === q));
  if (filtro === "todos") visibles.reverse();
  const hay = items.some(i => i.available), pendientes = pedidos.filter(pendiente).length;

  const entregar = (p: Pedido, si: boolean) => { setHecho(undefined); hacer(() => marcarEntregado(p.id, si), () => setHecho({ texto: `${p.name}: ${si ? "entregado" : "sin entregar"}.`, deshacer: () => entregar(p, !si) })); };
  type Pago = { paidCash: number; paidTransfer: number };
  const pagar = (p: Pedido, antes: Pago, ahora: Pago, texto: string) => {
    setHecho(undefined);
    hacer(() => marcarPago({ id: p.id, total: p.total, antes: { paidCash: antes.paidCash, paidTransfer: antes.paidTransfer }, ahora }), () => { setCobro(undefined); setHecho({ texto: `${p.name}: ${texto}.`, deshacer: () => pagar(p, ahora, { paidCash: antes.paidCash, paidTransfer: antes.paidTransfer }, "pago deshecho") }); });
  };
  const cobrar = (p: Pedido, medio: "paidCash" | "paidTransfer") => pagar(p, p, { paidCash: p.paidCash, paidTransfer: p.paidTransfer, [medio]: p[medio] + saldo(p) }, saldo(p) < 0 ? `devolviste ${pesos(-saldo(p))}` : `pagó ${pesos(saldo(p))}${medio === "paidCash" ? " en efectivo" : " por transferencia"}`);
  const alAnular = (p: Pedido, si: boolean) => { setHecho(undefined); hacer(() => anularPedido(p.id, si), () => { setAnular(undefined); setHecho({ texto: `${p.name}: pedido ${si ? "anulado" : "recuperado"}.`, deshacer: () => alAnular(p, !si) }); }); };
  const terminar = () => { setNuevo(false); setBorrador(b => b + 1); };

  return <>
    <div className="buffet-cabeza"><div><h2>Buffet del {dia.titulo}</h2>{!abierto && <p className="suave">Cerrado. Todavía podés marcar lo que se cobre después.</p>}</div>
      {abierto && hay && <div className="buffet-barra"><button className="btn buffet-nuevo" onClick={() => setNuevo(true)}><Icono nombre="mas" />Nuevo pedido</button></div>}
      {!abierto && <button className="btn linea chico" disabled={guardando} onClick={() => hacer(() => reabrirBuffet(dia.id))}>Reabrir</button>}</div>
    {dia.viejo && <Aviso tono="error">Este buffet quedó abierto de otro día. Cerralo desde “Cuentas” para empezar el de hoy.</Aviso>}
    <nav className="filtros buffet-vistas" aria-label="Partes del buffet">{[["pedidos", "Pedidos"], ...(abierto ? [["menu", "Menú del día"]] : []), ["cuentas", "Cuentas"]].map(([k, n]) => <button key={k} type="button" aria-current={vista === k ? "true" : undefined} onClick={() => setVista(k)}><span className="firme" data-texto={n}>{n}</span></button>)}</nav>

    {vista === "menu" && abierto && <MenuDelDia dayId={dia.id} items={items} />}

    {vista === "pedidos" && (!pedidos.length ? <Vacio titulo={hay ? "Todavía no hay pedidos." : "Falta cargar el menú."}>{hay ? <p>Tocá “Nuevo pedido” para tomar el primero.</p> : <><p>Poné qué hay hoy y cuánto sale. Después ya podés tomar pedidos.</p>{abierto && <button className="btn" onClick={() => setVista("menu")}>Cargar el menú</button>}</>}</Vacio> : <>
      {faltan.length > 0 && <div className="buffet-faltan"><h3>Falta entregar</h3><ul>{faltan.map(a => <li key={a.itemId}><b>{a.faltan}</b> {a.name}</li>)}</ul></div>}
      <div className="buffet-filtros">
        <div className="chips" role="group" aria-label="Qué pedidos ver">{FILTROS.map(([k, n, f]) => <button key={k} type="button" aria-pressed={filtro === k} onClick={() => setFiltro(k)}><b>{pedidos.filter(f).length}</b> {n}</button>)}</div>
        {pedidos.length > 7 && <input type="search" value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar por nombre" />}</div>
      {!visibles.length && <p className="suave buffet-nada">{q ? "No hay pedidos con ese nombre en esta lista." : VACIOS[filtro]}</p>}
      <ul className="pedidos">{visibles.map(p => {
        const s = saldo(p), pagado = p.paidCash + p.paidTransfer;
        return <li key={p.id} className={p.anulado ? "anulado" : undefined}>
          <div className="pedido-cabeza"><h3><span>{p.number}</span> {p.name}</h3><b>{pesos(p.total)}</b></div>
          <ul className="pedido-lineas">{p.lines.map(l => <li key={l.itemId}><b>{l.quantity}</b><span>{l.name}</span></li>)}</ul>
          {p.note && <p className="pedido-nota">{p.note}</p>}
          {p.anulado ? <div className="pedido-pie"><small>Anulado</small><button className="btn texto" disabled={guardando} onClick={() => alAnular(p, false)}>Recuperar</button></div> : <>
            {s !== 0 && pagado !== 0 && <p className="pedido-saldo">{s > 0 ? `Pagó ${pesos(pagado)}, faltan ${pesos(s)}` : `Pagó ${pesos(pagado)}, hay que devolverle ${pesos(-s)}`}</p>}
            <div className="pedido-estados">
              <button type="button" className="estado" aria-pressed={p.entregado} disabled={guardando} onClick={() => entregar(p, !p.entregado)}>{p.entregado && <Icono nombre="listo" />}{p.entregado ? "Entregado" : "Entregar"}</button>
              {s > 0 ? <button type="button" className="estado" disabled={guardando} onClick={() => setCobro(p)} aria-label={`Cobrar ${pesos(s)} a ${p.name}`}>{pagado ? `Cobrar ${pesos(s)}` : "Cobrar"}</button>
                : s < 0 ? <button type="button" className="estado" disabled={guardando} onClick={() => cobrar(p, "paidCash")}>Ya le devolví</button>
                  : p.total === 0 ? <span className="estado sin-cargo">Sin cargo</span>
                    : <button type="button" className="estado" aria-pressed="true" disabled={guardando} onClick={() => pagar(p, p, { paidCash: 0, paidTransfer: 0 }, "marcado como sin pagar")}><Icono nombre="listo" />Pagó</button>}
            </div>
            <div className="pedido-pie"><small>{p.hora}{s === 0 && pagado > 0 && `, ${p.paidCash && p.paidTransfer ? "efectivo y transferencia" : p.paidCash ? "efectivo" : "transferencia"}`}</small>{abierto && <button className="btn texto" onClick={() => setEditar(p)} aria-label={`Cambiar el pedido de ${p.name}`}>Cambiar</button>}<button className="btn texto quitar" onClick={() => setAnular(p)} aria-label={`Anular el pedido de ${p.name}`}>Anular</button></div></>}
        </li>;
      })}</ul></>)}

    {vista === "cuentas" && <div className="cuentas">
      <dl className="cuentas-total"><div><dt>Vendido</dt><dd>{pesos(r.vendido)}</dd></div><div><dt>En efectivo</dt><dd>{pesos(r.efectivo)}</dd></div><div><dt>Por transferencia</dt><dd>{pesos(r.transferencia)}</dd></div><div className={r.porCobrar ? "falta" : undefined}><dt>Falta cobrar</dt><dd>{pesos(r.porCobrar)}</dd></div>{r.aDevolver > 0 && <div className="falta"><dt>Hay que devolver</dt><dd>{pesos(r.aDevolver)}</dd></div>}</dl>
      {r.alimentos.length > 0 && <table><caption>Lo que se vendió</caption><thead><tr><th scope="col">Alimento</th><th scope="col">Cantidad</th><th scope="col">Total</th></tr></thead><tbody>{r.alimentos.map(a => <tr key={a.itemId}><th scope="row">{a.name}</th><td>{a.vendidos}</td><td>{pesos(a.importe)}</td></tr>)}</tbody></table>}
      {abierto && <button className="btn linea" onClick={() => setCerrar(true)}>Cerrar el buffet</button>}
    </div>}

    {(error || hecho) && <div className="buffet-aviso">{error ? <><Aviso tono="error">{error}</Aviso><button className="btn texto" onClick={limpiar}>Entendido</button></> : <><Aviso tono="listo">{hecho!.texto}</Aviso>{hecho!.deshacer && <button className="btn texto" disabled={guardando} onClick={hecho!.deshacer}>Deshacer</button>}</>}</div>}

    <Dialogo abierto={nuevo} alCerrar={() => setNuevo(false)} titulo="Nuevo pedido" escribir className="dialogo-pedido"><FormPedido key={borrador} dayId={dia.id} items={items} alGuardar={() => { terminar(); setHecho({ texto: "Pedido guardado." }); }} alCancelar={terminar} /></Dialogo>
    <Dialogo abierto={!!editar} alCerrar={() => setEditar(undefined)} titulo="Cambiar pedido" className="dialogo-pedido">{editar && <FormPedido key={editar.id} dayId={dia.id} items={items} pedido={editar} alGuardar={() => { setEditar(undefined); setHecho({ texto: "Cambios guardados." }); }} alCancelar={() => setEditar(undefined)} />}</Dialogo>
    <Dialogo abierto={!!cobro} alCerrar={() => setCobro(undefined)} titulo="Cobrar">{cobro && <><Cobrar key={cobro.id} nombre={cobro.name} monto={saldo(cobro)} guardando={guardando} alCobrar={medio => cobrar(cobro, medio)} alVolver={() => setCobro(undefined)} />{error && <Aviso tono="error">{error}</Aviso>}</>}</Dialogo>
    <Dialogo abierto={!!anular} alCerrar={() => setAnular(undefined)} titulo="Anular pedido">{anular && <><h2>¿Anular el pedido de {anular.name}?</h2><p>{anular.paidCash + anular.paidTransfer > 0 ? `Ya pagó ${pesos(anular.paidCash + anular.paidTransfer)}: acordate de devolvérselo. ` : ""}Deja de contar en el total. Queda en “Todos” por si lo querés recuperar.</p>
      <div className="acciones"><button className="btn peligro" disabled={guardando} onClick={() => alAnular(anular, true)}>Anular pedido</button><button className="btn linea" onClick={() => setAnular(undefined)}>Volver</button></div></>}</Dialogo>
    <Dialogo abierto={cerrar} alCerrar={() => setCerrar(false)} titulo="Cerrar el buffet"><h2>¿Cerrar el buffet?</h2>
      <p>{pendientes ? `${pendientes === 1 ? "Queda 1 pedido" : `Quedan ${pendientes} pedidos`} sin entregar o sin cobrar. ` : ""}No se van a poder tomar más pedidos. Queda guardado en “Días anteriores” y lo podés reabrir.</p>
      <div className="acciones"><button className="btn" disabled={guardando} onClick={() => hacer(() => cerrarBuffet(dia.id), () => setCerrar(false))}>Cerrar el buffet</button><button className="btn linea" onClick={() => setCerrar(false)}>Volver</button></div></Dialogo>
  </>;
}
