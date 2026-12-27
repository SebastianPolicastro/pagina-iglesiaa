// El video de bienvenida. Hasta que alguien toca reproducir solo se baja la portada (preload="none"), así la página no se vuelve pesada.
// Para cambiarlo: reemplazar los dos archivos de public/videos con otros de proporción 16:9.
export default function Introduccion({ titulo }: { titulo: string }) {
  return <video className="introduccion" controls playsInline preload="none" width={1024} height={576} poster="/videos/introduccion.webp" aria-label={titulo}>
    <source src="/videos/introduccion.mp4" type="video/mp4" />
    <a href="/videos/introduccion.mp4">Ver el video de introducción</a>
  </video>;
}
