import { Cargando } from "@/app/ui/Mensajes";

export default function Loading() {
  return <div className="calendario"><div className="in">
    <div className="calendario-titulo"><h1>Calendario</h1><p className="bajada">Los encuentros de cada mes.</p></div>
    <div className="mes-caja mes-espera" aria-hidden="true" /><div className="agenda"><Cargando titulo="calendario" /></div>
  </div></div>;
}
