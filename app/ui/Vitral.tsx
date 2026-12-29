// Vitrales con el arco y el escalón del logotipo, dibujados en vector con los colores del sitio. Son la decoración del sitio, y siempre hablan de Cristo.
const ARCO = "M0 500V170.5a170.5 170.5 0 0 1 341 0V500z", X = 170.5;
const N = "var(--negro)", M = "var(--marfil)", L = "var(--luz)", S = "var(--luz-suave)", A = "var(--acento)", C = "var(--acento-claro)";

// Los rayos de luz del fondo: salen de un punto y alternan dos tonos suaves
function Rayos({ y, colores }: { y: number; colores: string[] }) {
  const punto = (i: number) => { const a = (i * 22.5 - 11.25) * Math.PI / 180; return `${(X + 700 * Math.sin(a)).toFixed(1)} ${(y - 700 * Math.cos(a)).toFixed(1)}`; };
  return Array.from({ length: 16 }, (_, i) => <path key={i} fill={colores[i % colores.length]} d={`M${X} ${y}L${punto(i)}L${punto(i + 1)}z`} />);
}

const ala = <><path fill={M} d="M162 196C128 186 84 160 46 104c-8 44 4 74 24 94-8 2-12 2-16 0 8 26 30 42 50 42-6 6-12 8-18 8 18 18 48 20 76 2z" /><path fill="none" d="M70 198c22 14 48 16 70 10M104 240c16 0 30-4 42-12" /></>;

const MOTIVOS = {
  cena: <><Rayos y={150} colores={[S, L]} /><circle cx={X} cy="150" r="78" fill={M} /><path fill="none" d={`M${X} 104v92M124.5 150h92`} /><path fill={N} d="M-10 440h361v80H-10z" />
    <path fill={A} d="M92 236h157c0 66-30 100-66 108v44c0 14 34 16 40 40H118c6-24 40-26 40-40v-44c-36-8-66-42-66-108z" /><path fill={C} d="M92 236h157q0 24-6 42H98q-6-18-6-42z" /><path fill={L} d="M148 344h45v18h-45z" /></>,
  paloma: <><Rayos y={120} colores={[S, L]} /><circle cx={X} cy="200" r="128" fill={L} />
    {([[372, L], [406, C], [440, A], [474, N]] as const).map(([y, color]) => <path key={y} fill={color} d={`M-20 ${y}${"q24-26 48 0t48 0".repeat(4)}V520H-20z`} />)}
    <path fill={M} d="M146 108q24.5-16 49 0l-13 80h-23zM163 104l5 70M178 104l-5 70" />{ala}<g transform="matrix(-1 0 0 1 341 0)">{ala}</g>
    <path fill={A} d="M162 306l8.5 24 8.5-24z" /><path fill={M} d="M156 180c-10 34-10 70 0 92-6 24 4 40 14.5 40s20.5-16 14.5-40c10-22 10-58 0-92q-14.5-10-29 0z" /></>,
  fuego: <><Rayos y={250} colores={[S, L]} />
    <path fill={A} d="M170.5 84c14 52 84 92 84 172 0 56-38 92-84 92s-84-36-84-92c0-40 24-60 34-92 16 10 24 22 26 38 18-28 28-66 24-118z" /><path fill={C} d="M170.5 190c10 34 48 50 48 92 0 36-22 58-48 58s-48-22-48-58c0-34 38-54 48-92z" /><path fill={M} d="M170.5 262c6 18 22 26 22 46 0 18-10 30-22 30s-22-12-22-30c0-20 16-28 22-46z" />
    <path fill={N} d="M66 352h209v26H66z" /><path fill={L} d="M86 378h169v52H86zM86 430h169v80H86z" /><path fill="none" d="M142 378v52M199 378v52M114 430v80M170 430v80M227 430v80" /></>,
};
export type Motivo = keyof typeof MOTIVOS;

export default function Vitral({ motivo }: { motivo: Motivo }) {
  return <svg className="vitral" viewBox="0 0 404 530" aria-hidden="true" focusable="false">
    <clipPath id={`arco-${motivo}`}><path d={ARCO} /></clipPath>
    <g transform="translate(31.5)" clipPath={`url(#arco-${motivo})`} stroke={N} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">{MOTIVOS[motivo]}<path fill="none" strokeWidth="18" d={ARCO} /></g>
    <path fill={N} d="M0 516h21v12H0zM35 516h333v12H35zM382 516h22v12h-22z" />
  </svg>;
}
