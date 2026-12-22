"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { secciones } from "@/lib/enlaces";
import Icono from "./ui/Icono";

export default function Menu() {
  const ruta = usePathname() ?? "";
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null), nav = useRef<HTMLElement>(null);
  const cerrar = () => setAbierto(false);
  const actual = (href: string) => (href === "/" ? ruta === href : ruta.startsWith(href)) ? "page" as const : undefined;

  // El achique de la barra lo hace el CSS. Esto cubre a los navegadores que no lo soportan y a quien pidió menos movimiento.
  useEffect(() => {
    if (CSS.supports("animation-timeline: scroll()") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const raiz = document.documentElement, medir = () => raiz.classList.toggle("compacta", scrollY > (raiz.classList.contains("compacta") ? 24 : 72));
    medir();
    addEventListener("scroll", medir, { passive: true });
    return () => { removeEventListener("scroll", medir); raiz.classList.remove("compacta"); };
  }, []);

  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => { if (e.key === "Escape") { setAbierto(false); boton.current?.focus({ preventScroll: true }); } };
    const foco = (e: FocusEvent) => { const t = e.target as Node; if (!nav.current?.contains(t) && !boton.current?.contains(t)) setAbierto(false); };
    const ancho = window.matchMedia("(min-width: 60rem)");
    document.documentElement.classList.add("menu-abierto");
    document.addEventListener("keydown", tecla);
    document.addEventListener("focusin", foco);
    ancho.addEventListener("change", cerrar);
    return () => {
      document.documentElement.classList.remove("menu-abierto");
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("focusin", foco);
      ancho.removeEventListener("change", cerrar);
    };
  }, [abierto]);

  return <>
    <button ref={boton} className="menu-boton" type="button" aria-expanded={abierto} aria-controls="menu-principal" onClick={() => setAbierto(!abierto)}>
      <Icono nombre={abierto ? "cerrar" : "menu"} />{abierto ? "Cerrar" : "Menú"}</button>
    <nav ref={nav} id="menu-principal" className={`menu${abierto ? " abierto" : ""}`} aria-label="Principal">
      {secciones.map(({ href, nombre }) => <Link key={href} href={href} aria-current={actual(href)} onClick={cerrar}><span className="firme" data-texto={nombre}>{nombre}</span></Link>)}
      <Link className="menu-gestion" href="/admin" prefetch={false} aria-current={actual("/admin")} onClick={cerrar}><Icono nombre="candado" /><span className="firme" data-texto="Gestión">Gestión</span></Link>
    </nav>
  </>;
}
