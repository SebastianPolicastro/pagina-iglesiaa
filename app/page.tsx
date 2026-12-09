import { sitio } from "@/lib/sitio";
export default function Inicio() {
  return <>
    <section className="oscuro"><div className="in dos"><div><h1>Bienvenidos a casa</h1><p>{sitio.presentacion}</p>
      <a className="btn" href="/horarios">Ver horarios</a>
      <a className="btn linea" href="https://www.google.com/maps/search/?api=1&query=Cochabamba+3116+Buenos+Aires">Cómo llegar</a></div>
      <div className="arco"><img src="/puerta.webp" alt="" /></div></div></section>
    <section><div className="in angosto portada"><h2>Nuestra historia</h2><p>{sitio.historia}</p>
      <p className="bajada">Si es tu primera vez, acercate: va a haber alguien para recibirte. También nos reunimos en células.</p></div></section>
  </>;
}
