import type { ReactNode } from "react";
import { pesos, resumen, saldo } from "@/lib/buffet.mjs";
import type { Pedido } from "./tipos";

// Las cuentas de un buffet, abierto o ya cerrado. `alDeudor` es lo que va al lado de quien debe; si falta, solo el importe.
export default function Cuentas({ pedidos, alDeudor, children }: { pedidos: Pedido[]; alDeudor?: (p: Pedido) => ReactNode; children?: ReactNode }) {
  const r = resumen(pedidos), deben = pedidos.filter(p => !p.anulado && saldo(p) > 0);
  return <div className="cuentas">
    <div><dl className="cuentas-total"><div><dt>Vendido</dt><dd>{pesos(r.vendido)}</dd></div><div><dt>En efectivo</dt><dd>{pesos(r.efectivo)}</dd></div><div><dt>Por transferencia</dt><dd>{pesos(r.transferencia)}</dd></div><div className={r.porCobrar ? "falta" : undefined}><dt>Falta cobrar</dt><dd>{pesos(r.porCobrar)}</dd></div>{r.aDevolver > 0 && <div className="falta"><dt>Hay que devolver</dt><dd>{pesos(r.aDevolver)}</dd></div>}</dl>
      {deben.length > 0 && <div className="cuentas-deben"><h3>Quién debe</h3><ul>{deben.map(p => <li key={p.id}><span>{p.name}</span>{alDeudor ? alDeudor(p) : <b>{pesos(saldo(p))}</b>}</li>)}</ul></div>}</div>
    {r.alimentos.length > 0 && <table><caption>Lo que se vendió</caption><thead><tr><th scope="col">Alimento</th><th scope="col">Cantidad</th><th scope="col">Total</th></tr></thead><tbody>{r.alimentos.map(a => <tr key={a.itemId}><th scope="row">{a.name}</th><td>{a.vendidos}</td><td>{pesos(a.importe)}</td></tr>)}</tbody></table>}
    {children && <div className="acciones">{children}</div>}
  </div>;
}
