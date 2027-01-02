"use client";
import { useEffect, useOptimistic, useState } from "react";
import { conStock, cuentasEnTexto, llano, numerar, pendiente, pesos, resumen, saldo } from "@/lib/buffet.mjs";
import { alReves, aplicar, estaListo, porPreparar } from "@/lib/cocina.mjs";
import Icono from "@/app/ui/Icono";
import { Aviso, Vacio } from "@/app/ui/Mensajes";
import { anularPedido, cerrarBuffet, marcarCocina, marcarEntregado, marcarPago } from "./actions";
import Ayudantes from "./Ayudantes";
import Cobrar from "./Cobrar";
import Cocina, { type Cambio } from "./Cocina";
import Dialogo from "./Dialogo";
import FormPedido, { hayBorrador, type Elegido } from "./FormPedido";
import MenuDelDia from "./MenuDelDia";
import type { Dia, Pedido } from "./tipos";
import { useAccion } from "./usarAccion";
import { useAlDia } from "./usarAlDia";

// Primero lo que se usa durante el servicio; después, lo de antes y después de atender.
const VISTAS = [["pedidos", "Pedidos"], ["cocina", "Cocina"], ["cuentas", "Cuentas"], ["comidas", "Comidas"]] as const;
type Vista = typeof VISTAS[number][0];
const FILTROS = [
  ["pendientes", "Pendientes", pendiente],
  ["todos", "Todos", () => true],
] as const;
// `codigo` es el que suma ayudantes, y solo lo tiene quien entró por Gestión. Sin él se ve la versión del ayudante: sin cuentas, precios ni cierre.
export default function Buffet({ inicial, codigo }: { inicial: Dia; codigo?: string }) {
  const ayudante = !codigo, vistas = VISTAS.filter(([k]) => !ayudante || k !== "cuentas");
  const { dia, aviso } = useAlDia(inicial);
  // Lo que se toca cambia al instante, sin esperar al servidor.
  const [todos, anticipar] = useOptimistic(dia.pedidos, (lista: Pedido[], cambio: Partial<Pedido> & { id: string } | Cambio[]) => Array.isArray(cambio) ? aplicar(lista, cambio) : lista.map(p => p.id === cambio.id ? { ...p, ...cambio } : p));
  const items = conStock(dia.items, todos);
  const pedidos = numerar(todos), activos = pedidos.filter(p => !p.anulado), eliminados = pedidos.filter(p => p.anulado);
  const [vista, irA] = useState<Vista>(!items.length && !ayudante ? "comidas" : "pedidos");
  // La parte que se ve queda en la dirección: si se recarga la página, vuelve a la misma.
  const setVista = (v: Vista) => { irA(v); history.replaceState(null, "", v === "pedidos" ? location.pathname : `#${v}`); };
  useEffect(() => { const v = VISTAS.find(([k]) => location.hash === `#${k}` && !(ayudante && k === "cuentas")); if (v) queueMicrotask(() => irA(v[0])); }, [ayudante]);
  const [filtro, setFiltro] = useState<string>("pendientes"), [buscar, setBuscar] = useState("");
  const [nuevo, setNuevo] = useState(false), [ocupados, setOcupados] = useState<string[]>([]);
  const [editar, setEditar] = useState<{ pedido: Pedido; sumar?: Elegido }>(), [anularId, setAnular] = useState(""), [cobroId, setCobro] = useState(""), [cerrar, setCerrar] = useState(false), [sumar, setSumar] = useState(false);
  const [hecho, setHecho] = useState<{ texto: string; deshacer?: () => void }>();
  const { guardando, error, hacer, limpiar } = useAccion();
  useEffect(() => { if (!hecho) return; const t = setTimeout(() => setHecho(undefined), 7000); return () => clearTimeout(t); }, [hecho]);

  const r = resumen(pedidos), pasa = FILTROS.find(f => f[0] === filtro)![2], q = llano(buscar);
  const visibles = activos.filter(p => pasa(p) && (!q || llano(p.name).includes(q) || String(p.number) === q));
  if (filtro === "todos") visibles.reverse();
  // Si la página se recargó con un pedido a medio cargar, se vuelve a abrir donde estaba.
  useEffect(() => { if (hayBorrador(inicial.id)) queueMicrotask(() => setNuevo(true)); }, [inicial.id]);
  const hay = items.some(i => i.hay), sinEntregar = pedidos.filter(p => !p.anulado && !p.entregado).length, deben = pedidos.filter(p => !p.anulado && saldo(p) > 0);
  const cuantos: Partial<Record<Vista, [number, string]>> = { pedidos: [pedidos.filter(pendiente).length, "pendientes"], cocina: [porPreparar(pedidos).reduce((s, t) => s + t.pendientes, 0), "por preparar"] };
  const cobro = pedidos.find(p => p.id === cobroId && saldo(p) !== 0), anular = pedidos.find(p => p.id === anularId);

  // Traba solo ese pedido mientras se guarda: un doble toque no lo marca y desmarca.
  const cambiar = (p: Pedido, accion: Parameters<typeof hacer>[0], cambio: Partial<Pedido>, texto: string, deshacer: () => void) => {
    setHecho(undefined); setOcupados(o => [...o, p.id]);
    hacer(accion, bien => { setOcupados(o => o.filter(x => x !== p.id)); if (bien) setHecho({ texto: `${p.name}: ${texto}.`, deshacer }); }, () => anticipar({ id: p.id, ...cambio }));
  };
  const entregar = (p: Pedido, si: boolean) => cambiar(p, () => marcarEntregado(p.id, si), { entregado: si }, si ? "entregado" : "sin entregar", () => entregar(p, !si));
  const marcar = (cambios: Cambio[], texto: string) => {
    const ids = [...new Set(cambios.map(c => c.orderId))];
    setHecho(undefined); setOcupados(o => [...o, ...ids]);
    hacer(() => marcarCocina(dia.id, cambios), bien => { setOcupados(o => o.filter(x => !ids.includes(x))); if (bien) setHecho({ texto: `${texto}.`, deshacer: () => marcar(alReves(cambios), "Deshecho") }); }, () => anticipar(cambios));
  };
  type Pago = { paidCash: number; paidTransfer: number };
  const pagar = (p: Pedido, antes: Pago, ahora: Pago, texto: string) => {
    const previo = { paidCash: antes.paidCash, paidTransfer: antes.paidTransfer };
    setCobro("");
    cambiar(p, () => marcarPago({ id: p.id, total: p.total, antes: previo, ahora }), ahora, texto, () => pagar(p, ahora, previo, "pago deshecho"));
  };
  const cobrar = (p: Pedido, medio: "paidCash" | "paidTransfer") => pagar(p, p, { paidCash: p.paidCash, paidTransfer: p.paidTransfer, [medio]: p[medio] + saldo(p) }, `${saldo(p) < 0 ? `devolviste ${pesos(-saldo(p))}` : `pagó ${pesos(saldo(p))}`}${medio === "paidCash" ? " en efectivo" : " por transferencia"}`);
  // Se elimina de un toque, porque se puede deshacer. Solo pregunta si ya pagó, para que no quede plata sin devolver.
  const alAnular = (p: Pedido, si: boolean) => { setAnular(""); cambiar(p, () => anularPedido(p.id, si), { anulado: si }, `pedido ${si ? "eliminado" : "recuperado"}`, () => alAnular(p, !si)); };
  const guardado = (texto: string) => { setNuevo(false); setEditar(undefined); setVista("pedidos"); setHecho({ texto }); };
  const mandar = async (text: string, copiado: string) => {
    try {
      if (navigator.share) await navigator.share({ text });
      else { await navigator.clipboard.writeText(text); setHecho({ texto: copiado }); }
    } catch { /* cerró el cuadro de compartir */ }
  };
  const compartir = () => mandar(cuentasEnTexto(dia.titulo, pedidos), "Cuentas copiadas. Pegalas donde quieras.");

  return <>
    <div className="buffet-cabeza"><div className="buffet-arriba">{!ayudante && <a className="volver" href="/admin"><Icono nombre="anterior" />Volver a Gestión</a>}{!ayudante && !dia.viejo && <button className="btn texto" onClick={() => setSumar(true)}>Sumar ayudantes</button>}</div><h2>Buffet del {dia.titulo}</h2>
      {hay && <div className={`buffet-barra${vista === "cocina" ? " en-cocina" : ""}`}><button className="btn" onClick={() => setNuevo(true)}><Icono nombre="mas" />Nuevo pedido</button></div>}</div>
    {aviso && <Aviso tono="error">{aviso === "red" ? "Sin conexión. Lo que ves puede estar desactualizado." : aviso === "pausa" ? "En pausa porque nadie usó la pantalla. Tocá en cualquier lado para actualizar." : ayudante ? "Se cerró el buffet o terminó tu acceso. Si seguís ayudando, pedí el código de nuevo." : <>Se cerró tu sesión, quizás porque alguien entró con tu misma cuenta. <a href="/admin/login" target="_blank">Volver a entrar</a></>}</Aviso>}
    {dia.viejo && <div className="buffet-viejo"><Aviso tono="error">Este buffet quedó abierto de otro día.</Aviso>{!ayudante && <button className="btn texto" onClick={() => setCerrar(true)}>Cerrarlo</button>}</div>}
    <nav className="buffet-vistas" aria-label="Partes del buffet">{vistas.map(([k, n]) => { const c = cuantos[k]; return <button key={k} type="button" aria-current={vista === k ? "true" : undefined} aria-label={c?.[0] ? `${n}, ${c[0]} ${c[1]}` : undefined} onClick={() => { setVista(k); scrollTo({ top: 0, behavior: "instant" }); }}><Icono nombre={k} /><span className="firme" data-texto={n}>{n}</span>{!!c?.[0] && <b>{c[0]}</b>}</button>; })}</nav>

    {vista === "cocina" && <Cocina pedidos={pedidos} ocupados={ocupados} marcar={marcar} />}
    {vista === "comidas" && <MenuDelDia dayId={dia.id} items={items} soloHay={ayudante} />}

    {vista === "pedidos" && (!activos.length ? <Vacio titulo={hay ? "Todavía no hay pedidos." : items.length ? "Se terminó todo." : "Falta cargar las comidas."}>{hay ? <p>Tocá “Nuevo pedido” para tomar el primero.</p> : <><p>{items.length ? "Actualizá qué hay para poder tomar pedidos." : ayudante ? "Las carga quien está a cargo del buffet." : "Poné qué hay hoy y cuánto sale. Después ya podés tomar pedidos."}</p>{(items.length > 0 || !ayudante) && <button className="btn" onClick={() => setVista("comidas")}>{items.length ? "Ver las comidas" : "Cargar las comidas"}</button>}</>}</Vacio> : <>
      <div className="buffet-filtros">
        <div className="chips" role="group" aria-label="Qué pedidos ver">{FILTROS.map(([k, n, f]) => <button key={k} type="button" aria-pressed={filtro === k} onClick={() => setFiltro(k)}><b>{activos.filter(f).length}</b> {n}</button>)}</div>
        {activos.length > 7 && <input type="search" value={buscar} onChange={e => setBuscar(e.target.value)} placeholder="Buscar por nombre" aria-label="Buscar por nombre" />}</div>
      {!visibles.length && <p className="suave buffet-nada">{q ? "No hay pedidos con ese nombre en esta lista." : "Está todo entregado y cobrado."}</p>}
      <ul className="pedidos">{visibles.map(p => {
        const s = saldo(p), pagado = p.paidCash + p.paidTransfer;
        return <li key={p.id}>
          <div className="pedido-cabeza"><h3><span>{p.number}</span> {p.name}</h3><b>{pesos(p.total)}</b></div>
          {estaListo(p) && <p className="pedido-listo"><Icono nombre="listo" />Listo para entregar</p>}
          <ul className="pedido-lineas">{p.lines.map(l => <li key={l.itemId} className={!p.entregado && l.delivered === l.quantity ? "llevado" : undefined}><b>{l.quantity}</b><span>{l.name}{l.note && <em>{l.note}</em>}{!p.entregado && l.delivered > 0 && <small>{l.delivered === l.quantity ? "ya entregado" : `falta entregar ${l.quantity - l.delivered}`}</small>}</span></li>)}</ul>
          {p.note && <p className="pedido-nota">Todo el pedido: {p.note}</p>}
            {s !== 0 && pagado !== 0 && <p className="pedido-saldo">{s > 0 ? `Pagó ${pesos(pagado)}, faltan ${pesos(s)}` : `Pagó ${pesos(pagado)}, hay que devolverle ${pesos(-s)}`}</p>}
            <div className="pedido-estados">
              <button type="button" className="estado" aria-pressed={p.entregado} disabled={ocupados.includes(p.id)} onClick={() => entregar(p, !p.entregado)}>{p.entregado && <Icono nombre="listo" />}{p.entregado ? "Entregado" : "Entregar"}</button>
              {s > 0 ? <button type="button" className="estado" disabled={ocupados.includes(p.id)} onClick={() => setCobro(p.id)} aria-label={`Cobrar ${pesos(s)} a ${p.name}`}>{pagado ? `Cobrar ${pesos(s)}` : "Cobrar"}</button>
                : s < 0 ? <button type="button" className="estado" disabled={ocupados.includes(p.id)} onClick={() => setCobro(p.id)} aria-label={`Devolver ${pesos(-s)} a ${p.name}`}>Devolver</button>
                  : p.total === 0 ? <span className="estado sin-cargo">Sin cargo</span>
                    : <button type="button" className="estado" aria-pressed="true" disabled={ocupados.includes(p.id)} onClick={() => pagar(p, p, { paidCash: 0, paidTransfer: 0 }, "marcado como sin pagar")}><Icono nombre="listo" />Pagó</button>}
            </div>
            <div className="pedido-pie"><small>{p.hora}{s === 0 && pagado > 0 && `, ${p.paidCash && p.paidTransfer ? "efectivo y transferencia" : p.paidCash ? "efectivo" : "transferencia"}`}</small><button className="btn texto quitar" disabled={ocupados.includes(p.id)} onClick={() => pagado ? setAnular(p.id) : alAnular(p, true)} aria-label={`Eliminar el pedido de ${p.name}`}>Eliminar</button><button className="btn texto" onClick={() => setEditar({ pedido: p })} aria-label={`Editar el pedido de ${p.name}`}>Editar</button></div>
        </li>;
      })}</ul></>)}
    {vista === "pedidos" && eliminados.length > 0 && (filtro === "todos" || !activos.length) && <details className="cocina-listos"><summary>Eliminados: {eliminados.length}</summary><ul>{eliminados.map(p => <li key={p.id}><span>{p.name}<small>{p.lines.map(l => `${l.quantity} ${l.name}`).join(", ")}</small></span>
      <button type="button" className="btn texto" disabled={ocupados.includes(p.id)} onClick={() => alAnular(p, false)} aria-label={`Recuperar el pedido de ${p.name}`}>Recuperar</button></li>)}</ul></details>}

    {vista === "cuentas" && <div className="cuentas">
      <div><dl className="cuentas-total"><div><dt>Vendido</dt><dd>{pesos(r.vendido)}</dd></div><div><dt>En efectivo</dt><dd>{pesos(r.efectivo)}</dd></div><div><dt>Por transferencia</dt><dd>{pesos(r.transferencia)}</dd></div><div className={r.porCobrar ? "falta" : undefined}><dt>Falta cobrar</dt><dd>{pesos(r.porCobrar)}</dd></div>{r.aDevolver > 0 && <div className="falta"><dt>Hay que devolver</dt><dd>{pesos(r.aDevolver)}</dd></div>}</dl>
      {deben.length > 0 && <div className="cuentas-deben"><h3>Quién debe</h3><ul>{deben.map(p => <li key={p.id}><span>{p.name}</span><button className="btn texto" disabled={ocupados.includes(p.id)} onClick={() => setCobro(p.id)} aria-label={`Cobrar ${pesos(saldo(p))} a ${p.name}`}>Cobrar {pesos(saldo(p))}</button></li>)}</ul></div>}</div>
      {r.alimentos.length > 0 && <table><caption>Lo que se vendió</caption><thead><tr><th scope="col">Alimento</th><th scope="col">Cantidad</th><th scope="col">Total</th></tr></thead><tbody>{r.alimentos.map(a => <tr key={a.itemId}><th scope="row">{a.name}</th><td>{a.vendidos}</td><td>{pesos(a.importe)}</td></tr>)}</tbody></table>}
      <div className="acciones">{r.pedidos > 0 && <button className="btn linea" onClick={compartir}>Compartir las cuentas</button>}<button className="btn linea" onClick={() => setCerrar(true)}>Cerrar el buffet</button></div>
    </div>}

    {(error || hecho) && <div className="buffet-aviso">{error ? <><Aviso tono="error">{error}</Aviso><button className="btn texto" onClick={limpiar}>Entendido</button></> : <><Aviso tono="listo">{hecho!.texto}</Aviso>{hecho!.deshacer && <button className="btn texto" onClick={hecho!.deshacer}>Deshacer</button>}</>}</div>}

    <Dialogo abierto={nuevo} alCerrar={() => setNuevo(false)} titulo="Nuevo pedido" escribir className="dialogo-pedido">{nuevo && <FormPedido dayId={dia.id} items={items} pedidos={pedidos} alGuardar={guardado} alCancelar={() => setNuevo(false)} alAbrir={(pedido, sumar) => { setNuevo(false); setEditar({ pedido, sumar }); }} />}</Dialogo>
    <Dialogo abierto={!!editar} alCerrar={() => setEditar(undefined)} titulo="Editar pedido" className="dialogo-pedido">{editar && <FormPedido key={editar.pedido.id} dayId={dia.id} items={items} {...editar} alGuardar={guardado} alCancelar={() => setEditar(undefined)} />}</Dialogo>
    <Dialogo abierto={!!cobro} alCerrar={() => setCobro("")} titulo={cobro && saldo(cobro) < 0 ? "Devolver" : "Cobrar"}>{cobro && <Cobrar nombre={cobro.name} monto={saldo(cobro)} alCobrar={medio => cobrar(cobro, medio)} alVolver={() => setCobro("")} />}</Dialogo>
    <Dialogo abierto={!!anular} alCerrar={() => setAnular("")} titulo="Eliminar pedido">{anular && <><h2>¿Eliminar el pedido de {anular.name}?</h2><p>Ya pagó {pesos(anular.paidCash + anular.paidTransfer)}: acordate de devolvérselo.</p>
      <div className="acciones"><button className="btn peligro" onClick={() => alAnular(anular, true)}>Eliminar pedido</button><button className="btn linea" onClick={() => setAnular("")}>Volver</button></div></>}</Dialogo>
    {codigo && <>
    <Dialogo abierto={sumar} alCerrar={() => setSumar(false)} titulo="Sumar ayudantes">{sumar && <Ayudantes codigo={codigo} alCompartir={enlace => { setSumar(false); void mandar(enlace, "Enlace copiado. Mandáselo solo a quien va a ayudar."); }} alVolver={() => setSumar(false)} />}</Dialogo>
    <Dialogo abierto={cerrar} alCerrar={() => setCerrar(false)} titulo="Cerrar el buffet"><h2>¿Cerrar el buffet?</h2>
      <p>{sinEntregar > 0 && `${sinEntregar === 1 ? "Queda 1 pedido" : `Quedan ${sinEntregar} pedidos`} sin entregar. `}{r.porCobrar > 0 && `Falta cobrar ${pesos(r.porCobrar)}. `}Al cerrar ya no vas a ver estas cuentas acá: compartilas antes. Si fue sin querer, lo podés reabrir en las próximas horas.</p>
      <div className="acciones"><button className="btn" disabled={guardando} onClick={() => hacer(() => cerrarBuffet(dia.id), () => setCerrar(false))}>Cerrar el buffet</button>{r.pedidos > 0 && <button className="btn linea" onClick={compartir}>Compartir las cuentas</button>}<button className="btn linea" onClick={() => setCerrar(false)}>Volver</button></div></Dialogo>
    </>}
  </>;
}
