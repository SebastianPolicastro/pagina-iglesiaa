const TABS = [["material", "Material"], ["anuncios", "Anuncios"], ["eventos", "Eventos"], ["examenes", "Exámenes"], ["buffet", "Buffet"], ["papelera", "Papelera"], ["registro", "Registro"]];

// Las secciones de Gestión. Los exámenes y el buffet tienen su propia página.
const PROPIAS = ["examenes", "buffet"];
export default function Pestanas({ actual }: { actual: string }) {
  return <nav className="tabs" aria-label="Secciones de Gestión">{TABS.map(([k, n]) => <a key={k} href={PROPIAS.includes(k) ? `/admin/${k}` : `/admin?tab=${k}`} aria-current={actual === k ? "page" : undefined}><span className="firme" data-texto={n}>{n}</span></a>)}</nav>;
}
