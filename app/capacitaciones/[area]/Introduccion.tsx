"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// El video de bienvenida, con portada propia: los controles del navegador recién aparecen al reproducir, y al terminar vuelve la portada.
// Hasta entonces solo se baja la imagen (preload="none"). Para cambiarlo: reemplazar public/videos/introduccion.mp4, sus subtítulos en introduccion.vtt y, si hace falta, su portada, public/videos/portada-biblia.webp, en proporción 16:9.
export default function Introduccion({ titulo }: { titulo: string }) {
  const video = useRef<HTMLVideoElement>(null), boton = useRef<HTMLButtonElement>(null);
  const [visto, setVisto] = useState(false);
  // Tapado por la portada, el video no recibe el foco. Sin JavaScript la portada no está y quedan los controles comunes.
  useEffect(() => { if (video.current) video.current.inert = !visto; }, [visto]);
  const reproducir = () => {
    const v = video.current;
    if (!v) return;
    v.inert = false;
    setVisto(true);
    v.focus({ preventScroll: true });
    v.play().catch(() => {});   // si el navegador no lo deja arrancar solo, quedan a mano sus controles
  };
  const terminar = async () => {
    if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
    setVisto(false);
    requestAnimationFrame(() => boton.current?.focus({ preventScroll: true }));
  };
  return <div className="introduccion">
    <video ref={video} controls playsInline preload="none" width={1024} height={576} poster="/videos/portada-biblia.webp" aria-label={titulo} onEnded={terminar}>
      <source src="/videos/introduccion.mp4" type="video/mp4" />
      <track kind="captions" srcLang="es-AR" label="Español" src="/videos/introduccion.vtt" default />
      <a href="/videos/introduccion.mp4">Ver el video de introducción</a>
    </video>
    <button ref={boton} className="portada-video" type="button" hidden={visto} onClick={reproducir}>
      {/* En la portada, la Biblia abierta; quien habla aparece al reproducir */}
      <Image src="/videos/portada-biblia.webp" alt="" fill sizes="(min-width:68rem) 64rem, 100vw" loading="eager" fetchPriority="high" />
      <span className="reproducir"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l11-6.8a.8.8 0 0 0 0-1.4l-11-6.8a.8.8 0 0 0-1.2.7z" /></svg></span>
      <span className="video-texto"><b>Mirá la introducción</b><span>Un minuto y medio</span></span>
    </button>
  </div>;
}
