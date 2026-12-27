import { enlaceGoogle } from "@/lib/agendar.mjs";
import { enlaceEncuentro, lugarCompleto, origen } from "@/lib/enlaces";
import Icono from "@/app/ui/Icono";
import NuevaPestana from "@/app/ui/NuevaPestana";

// En el celular, un toque abre el calendario del teléfono, sin pasar por la página de Google.
// En la computadora se elige: Google Calendar solo existe como página. Todo anda sin JavaScript.
export default function Agendar({ encuentro: e }: { encuentro: { id: string; title: string; start: Date; end: Date | null; place: string | null; note: string } }) {
  const archivo = `/calendario/${e.id}/ics`, texto = <><Icono nombre="calendario" />Agendar<span className="oculto"> en mi calendario: {e.title}</span></>;
  return <><a className="agendar agendar-directo" href={archivo} rel="nofollow">{texto}</a><details className="agendar">
    <summary>{texto}</summary>
    <div>
      <a href={enlaceGoogle({ ...e, place: e.place ?? lugarCompleto }, origen + enlaceEncuentro(e))} target="_blank" rel="noreferrer nofollow">Google Calendar<NuevaPestana /></a>
      <a href={archivo} rel="nofollow">iPhone, Outlook u otro</a>
    </div>
  </details></>;
}
