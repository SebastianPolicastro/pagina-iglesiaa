// La fachada del logotipo, redibujada en vector con sus medidas originales (437 × 545).
// Con `luz`, la puerta está abierta y la luz sale hacia el piso; sin ella, está cerrada (página no encontrada y errores).
const columnas: [number, number][] = [[96, 94], [130, 179], [285, 179], [319, 94]];

export default function Puerta({ luz = false, className = "" }: { luz?: boolean; className?: string }) {
  return <svg className={`puerta ${className}`} viewBox={luz ? "0 0 437 700" : "0 0 437 545"} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
    <g fill="var(--negro)">
      <path d="M44 498V186.5a170.5 170.5 0 0 1 341 0V498z" />
      <path d="M17 512h21v17H17zM52 512h333v17H52zM399 512h22v17h-22z" />
    </g>
    <g fill="var(--hueco)">
      <path d="M205.5 53h18.5v32h31v17h-31v75h-18.5v-75h-32V85h32z" />
      <circle cx="181.5" cy="230.5" r="8.5" /><circle cx="247" cy="230.5" r="8.5" />
      {columnas.map(([x, y]) => <path key={x} d={`M${x} 499V${y + 6.5}a6.75 6.75 0 0 1 13.5 0V499z`} />)}
      <path d="M62.5 499V190c0-18 2.5-32 6.5-43 1.5-4 7-3 7 2v350zM366.5 499V190c0-18-2.5-32-6.5-43-1.5-4-7-3-7 2v350z" />
      <path d="M149 499V252a4 4 0 0 1 4-4h122a4 4 0 0 1 4 4v247z" />
    </g>
    {luz && <path className="haz" d="M157 497h58L1150 702H-1400z" />}
    {luz ? <><path className="abertura" d="M157 261h115.5v3L215 281v204l57.5 13H157z" /><circle cx="232" cy="382" r="7.2" fill="var(--negro)" /></>
      : <><path fill="none" stroke="var(--negro)" strokeWidth="5" d="M161.5 499V263.5h106V499" /><circle cx="181" cy="386" r="7.2" fill="var(--negro)" /></>}
  </svg>;
}
