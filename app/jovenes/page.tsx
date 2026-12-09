import { sitio } from "@/lib/sitio";
export default function Jovenes() {
  return <section className="oscuro"><div className="in dos">
    <img src="/marciano.webp" alt="Jóvenes y adolescentes" style={{ width: "100%", maxWidth: 440, borderRadius: "50%" }} />
    <div><h1>Jóvenes y adolescentes</h1><h2 style={{ color: "#b6ee16" }}>Viernes, 2 veces al mes</h2>
      <p>Adolescentes 19:30 hs<br />Jóvenes 21:00 hs</p><p>La fecha puede variar: confirmala en el calendario.</p>
      <a className="btn" style={{ background: "#e30613", color: "#fff" }} href={`https://instagram.com/${sitio.instagramJovenes}`}>@{sitio.instagramJovenes}</a>
      <a className="btn linea" href="/calendario">Ver calendario</a></div></div></section>;
}
