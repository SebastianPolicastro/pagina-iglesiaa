import Image from "next/image";
import Link from "next/link";
import { sitio } from "@/lib/sitio";
import { instagram, lugar } from "@/lib/enlaces";
import { agenda } from "@/lib/horarios";
import Cita from "@/app/ui/Cita";
import Icono from "@/app/ui/Icono";
import NuevaPestana from "@/app/ui/NuevaPestana";

const viernes = agenda.find(d => d.dia === "Viernes")!;
export const metadata = { title: "Jóvenes y adolescentes en Boedo", description: `Grupo cristiano de jóvenes y adolescentes en Boedo. Nos encontramos los viernes, ${viernes.cada}, en ${lugar}: ${viernes.horas.map(([hora, que]) => `${que.toLowerCase()} ${hora} hs`).join(" y ")}.` };

export default function Jovenes() {
  return <section className="jovenes">
    <div className="in jovenes-portada">
      <div className="jovenes-texto"><h1>Jóvenes y adolescentes</h1>
        <p><b>Viernes, {viernes.cada}.</b> La fecha puede variar: confirmala en Instagram. Nos encontramos en {lugar}.</p>
        <div className="acciones"><a className="btn" href={instagram(sitio.instagramJovenes)} target="_blank" rel="noreferrer"><Icono nombre="instagram" />@{sitio.instagramJovenes}<NuevaPestana /></a>
          <Link className="btn linea arena" href="/calendario"><Icono nombre="calendario" />Ver calendario</Link></div></div>
      <Image src="/marciano.webp" alt="Logo de jóvenes: un extraterrestre con micrófono junto a una puerta de iglesia" width={800} height={800} sizes="(max-width: 960px) 70vw, 540px" loading="eager" fetchPriority="high" />
    </div>
    <dl className="jovenes-horas">{viernes.horas.map(([hora, que]) => <div key={que}><dt>{que}</dt><dd>{hora}<small> hs</small></dd></div>)}</dl>
    <Cita cierre de="1 Timoteo 4:12">Ninguno tenga en poco tu&nbsp;juventud.</Cita>
  </section>;
}
