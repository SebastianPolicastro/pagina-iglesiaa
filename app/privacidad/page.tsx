import { instagram, lugarCompleto } from "@/lib/enlaces";
import { sitio } from "@/lib/sitio";
import Encabezado from "@/app/ui/Encabezado";
import NuevaPestana from "@/app/ui/NuevaPestana";

export const metadata = { title: "Privacidad", description: "Qué datos usa el sitio de la iglesia Una Puerta a la Esperanza, para qué, y cómo pedir que se corrijan o se borren." };

// Describe lo que el sitio hace de verdad. Si se agrega un formulario, otra medición o un servicio nuevo, hay que actualizarla.
export default function Privacidad() {
  return <><Encabezado titulo="Privacidad" bajada="Qué datos usa este sitio y para qué." />
    <div className="in seccion legales">
      <section><h2>Si solo visitás el sitio</h2>
        <p>No te pedimos ningún dato y no usamos cookies de publicidad ni de seguimiento. Contamos las visitas de forma anónima con Vercel Web Analytics, que no usa cookies: vemos qué páginas se abren, no quién las abre.</p>
        <p>Si marcás un material como leído, esa marca queda guardada solo en tu dispositivo.</p></section>
      <section><h2>Si rendís un examen</h2>
        <p>Los exámenes son formularios de Google. Lo que escribís ahí queda en Google y lo recibe quien administra ese formulario en la iglesia. Si sos menor de edad, completalo con el permiso de una persona adulta responsable.</p></section>
      <section><h2>Si pedís en el buffet</h2>
        <p>Anotamos el nombre que nos das, lo que pedís y si ya pagaste, para preparar y entregar tu pedido. Lo ve solo quien ingresa a Gestión. Pasados 90 días del cierre de ese buffet se borran el nombre y las aclaraciones, y quedan las cantidades y los importes.</p></section>
      <section><h2>Si ingresás a Líderes o a Gestión</h2>
        <p>Usamos una cookie para mantener tu sesión abierta hasta 8 horas. Para frenar a quien quiera adivinar claves, guardamos por 90 días una huella cifrada de la conexión, no la dirección de internet.</p></section>
      <section><h2>Dónde se guarda</h2>
        <p>El sitio funciona con servicios de Vercel y Neon, que tienen sus servidores fuera de Argentina. Los enlaces a Instagram, Google Maps y Google Calendar llevan a sitios con sus propias políticas.</p></section>
      <section><h2>Tus derechos</h2>
        <p>Podés pedir que te mostremos, corrijamos o borremos tus datos, según la Ley 25.326. El responsable es la iglesia Una Puerta a la Esperanza, {lugarCompleto}. Acercate en cualquier reunión o escribinos por Instagram a <a href={instagram(sitio.instagram)} target="_blank" rel="noreferrer">@{sitio.instagram}<NuevaPestana /></a>.</p>
        <p>La Agencia de Acceso a la Información Pública es el organismo que recibe los reclamos sobre protección de datos personales.</p></section>
    </div></>;
}
