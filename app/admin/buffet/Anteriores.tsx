import { cuentasEnTexto, pesos, resumen } from "@/lib/buffet.mjs";
import { buffetsCerrados } from "@/lib/buffet-abierto";
import Compartir from "./Compartir";
import Cuentas from "./Cuentas";
import EliminarBuffets from "./EliminarBuffets";

// Las cuentas de los buffets ya cerrados, hasta que sus pedidos se borran a los dos meses. Solo para Gestión.
export default async function Anteriores() {
  const { dias, ...guardados } = await buffetsCerrados();
  return dias.length > 0 && <section className="buffet-anteriores"><h2>Buffets anteriores</h2>
    <p className="suave">Las cuentas quedan acá dos meses.</p>
    {dias.map(d => <details key={d.id}><summary><span>{d.titulo}</span><b>{pesos(resumen(d.pedidos).vendido)}</b></summary>
      <Cuentas pedidos={d.pedidos}><Compartir texto={cuentasEnTexto(d.titulo, d.pedidos)} /></Cuentas></details>)}
    <EliminarBuffets {...guardados} />
  </section>;
}
