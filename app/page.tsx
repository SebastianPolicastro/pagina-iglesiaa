import { sitio } from "@/lib/sitio";
import Image from "next/image";

export default function Inicio() {
  return <>
    <section className="oscuro"><div className="in dos"><div><h1>Bienvenidos a casa</h1><p>{sitio.presentacion}</p>
      <a className="btn" href="/horarios">Ver horarios</a>
      <a className="btn linea" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(sitio.direccion)}`} target="_blank" rel="noreferrer">Cómo llegar</a></div>
      <div className="arco"><Image src="/puerta.webp" alt="" width={437} height={545} priority sizes="(max-width: 600px) 220px, 340px" /></div></div></section>
    <section><div className="in angosto portada"><h2>Nuestra historia</h2><p>{sitio.historia}</p>
      <p className="bajada">Si es tu primera vez, acercate: va a haber alguien para recibirte. También nos reunimos en células.</p></div></section>
  </>;
}
