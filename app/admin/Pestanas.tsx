const TABS = [["material", "Material"], ["anuncios", "Anuncios"], ["eventos", "Eventos"], ["buffet", "Buffet"], ["papelera", "Papelera"], ["registro", "Registro"]];

// Las secciones de Gestión. El buffet tiene su propia página.
export default function Pestanas({ actual }: { actual: string }) {
  return <nav className="tabs" aria-label="Secciones de Gestión">{TABS.map(([k, n]) => <a key={k} href={k === "buffet" ? "/admin/buffet" : `/admin?tab=${k}`} aria-current={actual === k ? "page" : undefined}><span className="firme" data-texto={n}>{n}</span></a>)}</nav>;
}
