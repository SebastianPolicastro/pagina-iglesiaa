import Encabezado from "@/app/ui/Encabezado";
import { Cargando } from "@/app/ui/Mensajes";

export default function Loading() {
  return <><Encabezado className="con-anuncio" titulo="Anuncios" bajada="Lo que está pasando en nuestra iglesia." /><Cargando titulo="anuncios" /></>;
}
