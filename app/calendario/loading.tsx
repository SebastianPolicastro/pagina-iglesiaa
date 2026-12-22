import Encabezado from "@/app/ui/Encabezado";
import { Cargando } from "@/app/ui/Mensajes";

export default function Loading() {
  return <><Encabezado className="con-mes" titulo="Calendario" bajada="Los encuentros de cada mes."><div className="mes-espera" aria-hidden="true" /></Encabezado><Cargando titulo="calendario" /></>;
}
