import { headers } from "next/headers";
import { enlaceGoogle, esAndroid } from "@/lib/agendar.mjs";
import { enlaceEncuentro, lugarCompleto, origen } from "@/lib/enlaces";
import Icono from "@/app/ui/Icono";
import NuevaPestana from "@/app/ui/NuevaPestana";

// En el celular, un toque: el iPhone abre su calendario con el archivo; Android, que al archivo lo descarga, va a Google Calendar con todo cargado.
// En la computadora se elige: Google Calendar solo existe como página. Todo anda sin JavaScript.
export default async function Agendar({ encuentro: e }: { encuentro: { id: string; title: string; start: Date; end: Date | null; place: string | null; note: string } }) {
  const archivo = `/calendario/${e.id}/ics`, google = enlaceGoogle({ ...e, place: e.place ?? lugarCompleto }, origen + enlaceEncuentro(e));
  const directo = esAndroid((await headers()).get("user-agent")) ? google : archivo;
  const texto = <><Icono nombre="calendario" />Agendar<span className="oculto"> en mi calendario: {e.title}</span></>;
  return <><a className="agendar agendar-directo" href={directo} rel="noreferrer nofollow">{texto}</a><details className="agendar">
    <summary>{texto}</summary>
    <div>
      <a href={google} target="_blank" rel="noreferrer nofollow">Google Calendar<NuevaPestana /></a>
      <a href={archivo} rel="nofollow">iPhone, Outlook u otro</a>
    </div>
  </details></>;
}
