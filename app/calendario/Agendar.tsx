import { enlaceGoogle } from "@/lib/agendar.mjs";
import { enlaceEncuentro, lugarCompleto, origen } from "@/lib/enlaces";
import Icono from "@/app/ui/Icono";
import NuevaPestana from "@/app/ui/NuevaPestana";

// Se abre sin JavaScript. Google va por enlace; iPhone, Outlook y los demás, por archivo.
export default function Agendar({ encuentro: e }: { encuentro: { id: string; title: string; start: Date; end: Date | null; place: string | null; note: string } }) {
  return <details className="agendar">
    <summary><Icono nombre="calendario" />Agendar<span className="oculto"> en mi calendario: {e.title}</span></summary>
    <div>
      <a href={enlaceGoogle({ ...e, place: e.place ?? lugarCompleto }, origen + enlaceEncuentro(e))} target="_blank" rel="noreferrer nofollow">Google Calendar<NuevaPestana /></a>
      <a href={`/calendario/${e.id}/ics`} rel="nofollow">iPhone, Outlook u otro</a>
    </div>
  </details>;
}
