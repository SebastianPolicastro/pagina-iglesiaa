import "./globals.css";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import Menu from "./Menu";
import Icono from "./ui/Icono";
import Medicion from "./ui/Medicion";
import NuevaPestana, { APARTE } from "./ui/NuevaPestana";
import { sitio } from "@/lib/sitio";
import { escribir, instagram, mapa, origen, secciones } from "@/lib/enlaces";

const titulos = Bricolage_Grotesque({ subsets: ["latin"], axes: ["opsz"], variable: "--fuente-titulos", display: "swap" });
const textos = Figtree({ subsets: ["latin"], variable: "--fuente-textos", display: "swap" });

export const metadata = {
  metadataBase: new URL(origen),
  alternates: { canonical: "./" },
  title: { default: "Una Puerta a la Esperanza", template: "%s | Una Puerta a la Esperanza" },
  description: "Una iglesia cristiana con las puertas abiertas en Boedo, Buenos Aires.",
  openGraph: { type: "website", locale: "es_AR", siteName: "Una Puerta a la Esperanza", url: "./" },
  twitter: { card: "summary_large_image" },
  robots: { "max-image-preview": "large" as const },   // permite que Google muestre la imagen en grande
};
export const viewport = { themeColor: "#000000" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="es-AR" className={`${titulos.variable} ${textos.variable}`} data-scroll-behavior="smooth"><body>
    <a className="saltar" href="#contenido">Ir al contenido</a>
    <header className="barra-sitio"><div className="in">
      <Link className="marca" href="/" aria-label="Una Puerta a la Esperanza, inicio"><Image src="/logo-claro.webp" alt="" width={955} height={535} sizes="125px" loading="eager" /></Link>
      <Menu /></div></header>
    <main id="contenido" tabIndex={-1}>{children}</main>
    <footer className="pie"><div className="in">
      <div className="pie-visita"><div><h2>Visitanos</h2><p className="pie-direccion">{sitio.direccion}</p>
        {sitio.telefono && <p>Tel. {sitio.telefono}</p>}</div>
        <div className="acciones"><a className="btn linea" href={mapa} target="_blank" rel="noreferrer"><Icono nombre="lugar" />Cómo llegar<NuevaPestana /></a>
          <a className="btn linea" href={escribir} target="_blank" rel="noreferrer"><Icono nombre="mensaje" />Escribinos<NuevaPestana /></a></div></div>
      <div className="pie-enlaces">
        <nav aria-label="Pie de página"><ul>{secciones.map(({ href, nombre }) => <li key={href}><Link href={href}>{nombre}</Link></li>)}<li className="pie-siempre"><Link href="/privacidad">Privacidad</Link></li><li><Link className="pie-gestion" href="/admin" prefetch={false} rel="nofollow">Gestión</Link></li></ul></nav>
        <ul aria-label="Instagram">
          <li><a href={instagram(sitio.instagram)} target="_blank" rel="noreferrer" aria-label={`Instagram de la iglesia: @${sitio.instagram}${APARTE}`}><Icono nombre="instagram" />@{sitio.instagram}</a></li>
          <li><a href={instagram(sitio.instagramJovenes)} target="_blank" rel="noreferrer" aria-label={`Instagram de jóvenes: @${sitio.instagramJovenes}${APARTE}`}><Icono nombre="instagram" />@{sitio.instagramJovenes}</a></li></ul></div>
    </div></footer>{process.env.VERCEL_ENV === "production" && <Medicion />}</body></html>;
}
