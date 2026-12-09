"use client";
import { usePathname } from "next/navigation";
import { useState } from "react";
const menu = [["/", "Inicio"], ["/horarios", "Horarios"], ["/capacitaciones", "Capacitaciones"], ["/jovenes", "Jóvenes"], ["/anuncios", "Anuncios"], ["/calendario", "Calendario"], ["/admin", "Gestión"]];
export default function Menu() {
  const ruta = usePathname();
  const [abierto, setAbierto] = useState(false);
  return <>
    <button className="hamburguesa" aria-expanded={abierto} onClick={() => setAbierto(!abierto)}>{abierto ? "Cerrar" : "Menú"}</button>
    <nav className={abierto ? "abierto" : ""}>{menu.map(([h, t]) =>
      <a key={h} href={h} aria-current={(h === "/" ? ruta === h : ruta.startsWith(h)) ? "page" : undefined}>{t}</a>)}</nav>
  </>;
}
