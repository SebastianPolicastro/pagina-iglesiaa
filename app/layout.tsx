import "./globals.css";
import Menu from "./Menu";
import { sitio } from "@/lib/sitio";
export const dynamic = "force-dynamic";
export const metadata = { title: "Una Puerta a la Esperanza" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="es"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;1,500&family=Oswald:wght@400;500&family=Source+Sans+3:wght@400;600&display=swap" /></head><body>
    <header><div className="in"><a href="/"><img src="/logo-header.webp" alt="Una Puerta a la Esperanza" /></a>
      <Menu /></div></header>
    <main>{children}</main>
    <footer><div className="in pie">
      <div><p className="bajada">Seguinos en Instagram</p>
        <a className="btn" href={`https://instagram.com/${sitio.instagram}`} target="_blank" rel="noreferrer">Iglesia @{sitio.instagram}</a>
        <a className="btn linea" href={`https://instagram.com/${sitio.instagramJovenes}`} target="_blank" rel="noreferrer">Jóvenes @{sitio.instagramJovenes}</a></div>
      <div><p className="bajada">Visitanos</p><p>{sitio.direccion}{sitio.telefono && <><br />Tel. {sitio.telefono}</>}</p>
        <a className="btn linea" href="https://www.google.com/maps/search/?api=1&query=Cochabamba+3116+Buenos+Aires" target="_blank" rel="noreferrer">Cómo llegar</a></div>
    </div></footer></body></html>;
}
