import { Suspense } from "react";
import Link from "next/link";
import { sitio } from "@/lib/sitio";
import { reuniones } from "@/lib/horarios";
import { instagram, lugar, mapa, origen, whatsapp } from "@/lib/enlaces";
import Cita from "./ui/Cita";
import Ficha from "./ui/Ficha";
import Icono from "./ui/Icono";
import NuevaPestana from "./ui/NuevaPestana";
import Proximo from "./ui/Proximo";
import Puerta from "./ui/Puerta";

// Un renglón en blanco en el texto de "Nuestra esperanza" separa párrafos; el primero se lee más grande.
const esperanza = sitio.esperanza.split(/\n\s*\n/);

// Lo que se lee en el resultado de Google. Los horarios salen de lib/horarios.ts.
const nombre = "Una Puerta a la Esperanza", cuando = reuniones.map(({ dia, hora }) => `${dia.toLowerCase()} ${hora}`).join(" y ");
export const metadata = {
  title: { absolute: `${nombre} | Iglesia cristiana en Boedo` },
  description: `Iglesia cristiana en Boedo, Buenos Aires. Nos reunimos ${cuando} hs en ${lugar.split(",")[0]}. Vení como estás: hay un lugar para vos y tu familia.`,
};

// Ficha para los buscadores, con los mismos datos que muestra el sitio
const [calle, barrio] = lugar.split(", ");
const imagen = `${origen}/opengraph-image.jpg`;
const ficha = { "@graph": [
  { "@type": "WebSite", "@id": `${origen}/#sitio`, name: nombre, alternateName: "Esperanza Boedo", url: `${origen}/`, inLanguage: "es-AR", publisher: { "@id": `${origen}/#iglesia` } },
  { "@type": "WebPage", "@id": `${origen}/#inicio`, url: `${origen}/`, name: nombre, isPartOf: { "@id": `${origen}/#sitio` }, primaryImageOfPage: { "@type": "ImageObject", url: imagen, width: 1200, height: 630 } },
  { "@type": "Church", "@id": `${origen}/#iglesia`, name: nombre, url: `${origen}/`, logo: `${origen}/icon.png`, image: imagen, description: sitio.presentacion,
    address: { "@type": "PostalAddress", streetAddress: calle, addressLocality: barrio, addressRegion: "Ciudad Autónoma de Buenos Aires", addressCountry: "AR" }, hasMap: mapa, sameAs: [instagram(sitio.instagram)] },
] };

export default function Inicio() {
  return <>
    <Ficha datos={ficha} />
    <section className="portada"><div className="in">
      <div className="portada-texto"><h1>Bienvenidos a&nbsp;casa</h1><p>{sitio.presentacion}</p>
        <div className="acciones"><Link className="btn" href="/horarios">Ver horarios</Link>
          <a className="btn linea arena" href={mapa} target="_blank" rel="noreferrer"><Icono nombre="lugar" />Cómo llegar<NuevaPestana /></a>
          {sitio.whatsapp && <a className="btn linea arena" href={whatsapp("Hola, quiero visitar la iglesia.")} target="_blank" rel="noreferrer">Escribinos por WhatsApp<NuevaPestana /></a>}</div></div>
      <Puerta luz />
    </div></section>

    <section className="esperanza" aria-labelledby="esperanza"><div className="in">
      <h2 id="esperanza">Nuestra esperanza</h2>
      <div className="esperanza-texto">{esperanza.map((parrafo, i) => <p key={i}>{parrafo}</p>)}</div>
    </div></section>

    <section className="lema" aria-label="Nuestro lema"><p className="in">{sitio.lema.map(frase => <span key={frase}>{frase} </span>)}</p></section>

    {/* Sigue sobre el mismo papel que el lema: cuándo nos reunimos y, enseguida, dónde */}
    <section className="encuentros" aria-labelledby="encuentros"><div className="in">
      <h2 id="encuentros" className="oculto">Cuándo nos reunimos</h2>
      <dl>{reuniones.map(({ dia, hora }) => <div key={dia}><dt>{dia}</dt><dd>{hora} <small>hs</small></dd></div>)}</dl>
      {/* Llega después que el resto: la portada no espera a la base */}
      <Suspense><Proximo /></Suspense>
    </div></section>
    <Cita cierre de="Mateo 18:20">Donde están dos o tres congregados en mi nombre, allí estoy en medio de&nbsp;ellos.</Cita>
  </>;
}
