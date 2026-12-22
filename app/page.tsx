import { Suspense } from "react";
import Link from "next/link";
import { sitio } from "@/lib/sitio";
import { agenda } from "@/lib/horarios";
import { instagram, mapa, origen } from "@/lib/enlaces";
import Icono from "./ui/Icono";
import Proximo from "./ui/Proximo";
import Puerta from "./ui/Puerta";

// Un renglón en blanco en el texto de la historia separa párrafos; el primero se lee más grande.
const historia = sitio.historia.split(/\n\s*\n/);
const reuniones = agenda.flatMap(({ dia, horas }) => horas.filter(([, que]) => que.startsWith("Reunión")).map(([hora, que]) => ({ dia, hora, que })));

// Ficha para los buscadores, con los mismos datos que muestra el sitio
const ficha = { "@context": "https://schema.org", "@type": "Church", name: "Una Puerta a la Esperanza", url: origen, image: `${origen}/opengraph-image.jpg`,
  address: { "@type": "PostalAddress", streetAddress: "Cochabamba 3116", addressLocality: "Boedo, Buenos Aires", addressCountry: "AR" }, sameAs: [instagram(sitio.instagram)] };

export default function Inicio() {
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ficha).replace(/</g, "\\u003c") }} />
    <section className="portada"><div className="in">
      <div className="portada-texto"><h1>Bienvenidos a&nbsp;casa</h1><p>{sitio.presentacion}</p>
        <div className="acciones"><Link className="btn" href="/horarios">Ver horarios</Link>
          <a className="btn linea" href={mapa} target="_blank" rel="noreferrer"><Icono nombre="lugar" />Cómo llegar</a></div></div>
      <Puerta luz />
    </div></section>

    <section className="historia" aria-labelledby="historia"><div className="in">
      <h2 id="historia">Nuestra historia</h2>
      <div>{historia.map((parrafo, i) => <p key={i}>{parrafo}</p>)}</div>
    </div></section>

    <section className="lema" aria-label="Nuestro lema"><p className="in">{sitio.lema.map(frase => <span key={frase}>{frase} </span>)}</p></section>

    {/* Llega después que el resto: la portada no espera a la base */}
    <Suspense><Proximo /></Suspense>

    <section className="primera-vez"><div className="in">
      <p className="primera-vez-texto">Si es tu primera vez, acercate: va a haber alguien para recibirte. También nos reunimos en células.</p>
      <div><ul>{reuniones.map(({ dia, hora, que }) => <li key={dia}><span><b>{dia}</b>{que}</span><time>{hora} <small>hs</small></time></li>)}</ul>
        <Link className="ver-mas" href="/horarios">Todos los horarios<Icono nombre="siguiente" /></Link></div>
    </div></section>
  </>;
}
