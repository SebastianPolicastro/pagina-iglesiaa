import { after } from "next/server";
import { db } from "@/lib/db";
import { fecha } from "@/lib/fechas";
import { DIAS_EN_PAPELERA, vaciarVencidos } from "@/lib/papelera";
import { restaurar } from "./actions";
import BotonEnviar from "../ui/BotonEnviar";
import { Vacio } from "../ui/Mensajes";

const TIPOS: Record<string, string> = { material: "Material", anuncio: "Anuncio", evento: "Evento", serie: "Evento que se repite", examen: "Examen" };

// Lo eliminado en los últimos 30 días, para volver a publicarlo.
export default async function Papelera() {
  after(() => vaciarVencidos().catch(error => console.error("No se pudo vaciar la papelera", error)));
  const lista = await db.papelera.findMany({ orderBy: { borrado: "desc" }, take: 100, select: { id: true, tipo: true, titulo: true, borrado: true } });
  return <div className="panel-lista"><h2>Papelera</h2>
    <p className="suave">Lo que eliminás queda acá {DIAS_EN_PAPELERA} días. Nadie más lo ve. Después se borra del todo.</p>
    {lista.map(x => <form className="item" action={restaurar} key={x.id}><input type="hidden" name="id" value={x.id} />
      <div className="info"><b>{x.titulo}</b><small>{TIPOS[x.tipo] ?? x.tipo}, eliminado el {fecha(x.borrado)}</small></div>
      <BotonEnviar className="btn linea chico" enviando="Recuperando…" aria-label={`Recuperar ${x.titulo}`}>Recuperar</BotonEnviar></form>)}
    {!lista.length && <Vacio titulo="La papelera está vacía." />}</div>;
}
