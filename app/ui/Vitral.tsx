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
  cena: <><Rayos y={150} colores={[S, L]} /><circle cx={X} cy="190" r="112" fill={M} /><path fill={N} d="M-10 446h361v80H-10z" />
    <path fill={A} d="M100 128h141c0 62-26 92-56 100v70c0 14 28 18 36 40H120c8-22 36-26 36-40v-70c-30-8-56-38-56-100z" /><path fill={C} d="M100 128h141q0 22-6 40H106q-6-18-6-40z" /><path fill={L} d="M148 228h45v18h-45z" />
    {/* El pan, partido en dos */}
    <path fill={C} d="M160 352l-12 22 14 18-12 22 8 32H62c-26 0-40-16-38-40 4-38 62-66 136-54z" /><path fill={C} d="M181 352l-10 24 14 18-12 22 10 30h96c26 0 40-16 38-40-4-38-62-66-136-54z" />
    <path fill="none" d="M58 392q10-16 28-22M94 386q8-14 24-18M283 392q-10-16-28-22M247 386q-8-14-24-18" /></>,
  paloma: <><Rayos y={120} colores={[S, L]} /><circle cx={X} cy="200" r="128" fill={L} />
    {([[372, L], [406, C], [440, A], [474, N]] as const).map(([y, color]) => <path key={y} fill={color} d={`M-20 ${y}${"q24-26 48 0t48 0".repeat(4)}V520H-20z`} />)}
    <path fill={M} d="M146 108q24.5-16 49 0l-13 80h-23zM163 104l5 70M178 104l-5 70" />{ala}<g transform="matrix(-1 0 0 1 341 0)">{ala}</g>
    <path fill={A} d="M162 306l8.5 24 8.5-24z" /><path fill={M} d="M156 180c-10 34-10 70 0 92-6 24 4 40 14.5 40s20.5-16 14.5-40c10-22 10-58 0-92q-14.5-10-29 0z" /></>,
  fuego: <><Rayos y={250} colores={[S, L]} />
    <path fill={A} d="M170.5 84c14 52 84 92 84 172 0 56-38 92-84 92s-84-36-84-92c0-40 24-60 34-92 16 10 24 22 26 38 18-28 28-66 24-118z" /><path fill={C} d="M170.5 190c10 34 48 50 48 92 0 36-22 58-48 58s-48-22-48-58c0-34 38-54 48-92z" /><path fill={M} d="M170.5 262c6 18 22 26 22 46 0 18-10 30-22 30s-22-12-22-30c0-20 16-28 22-46z" />
    <path fill={N} d="M66 352h209v26H66z" /><path fill={L} d="M86 378h169v52H86zM86 430h169v80H86z" /><path fill="none" d="M142 378v52M199 378v52M114 430v80M170 430v80M227 430v80" /></>,
  // La tumba abierta, con la piedra corrida: la mejor noticia
  tumba: <><Rayos y={330} colores={[S, L]} /><path fill={C} d="M-20 520V300C40 214 110 180 190 184c70 4 120 44 180 116v220z" /><path fill={A} d="M-20 520v-86c90-26 260-26 390 0v86z" />
    <path fill={N} d="M84 446V322a62 62 0 0 1 124 0v124z" /><path fill={M} d="M102 446V324a44 44 0 0 1 88 0v122z" /><path fill={L} d="M102 446h88l34 80H58z" />
    <circle cx="258" cy="392" r="62" fill={L} /><path fill="none" d="M222 372q14-24 40-24M286 420q-12 12-30 12" />
    <path fill={N} d="M163 70h15v34h32v15h-32v66h-15v-66h-32v-15h32z" /></>,
  // La vid y los pámpanos
  vid: <><Rayos y={210} colores={[S, L]} /><path fill="none" strokeWidth="16" d="M-10 96C60 60 90 128 170 112s100-52 190-24" /><path fill="none" strokeWidth="9" d="M170 112c4 24 0 40 0 66" />
    <path fill={A} d="M160 128c-30-22-70-22-104 4 10 6 14 12 14 20-12 2-22 10-28 22 16 0 24 6 28 14-6 10-8 20-4 34 40-2 78-34 94-94z" /><path fill="none" d="M156 134q-44 20-82 82M112 164l-36-10M96 184l4 26" />
    <path fill={A} d="M184 122c30-22 70-22 104 4-10 6-14 12-14 20 12 2 22 10 28 22-16 0-24 6-28 14 6 10 8 20 4 34-40-2-78-34-94-94z" /><path fill="none" d="M188 128q44 20 82 82M232 158l36-10M248 178l-4 26" />
    {[[104, 236], [148, 226], [193, 226], [237, 236], [126, 276], [170, 268], [215, 276], [148, 316], [193, 316], [126, 318], [215, 318], [170, 356], [148, 360], [193, 360], [170, 400]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="25" fill={C} />)}
    <path fill={N} d="M-10 462h361v60H-10z" /></>,
};
export type Motivo = keyof typeof MOTIVOS;

export default function Vitral({ motivo }: { motivo: Motivo }) {
  return <svg className="vitral" viewBox="0 0 404 530" aria-hidden="true" focusable="false">
    <clipPath id={`arco-${motivo}`}><path d={ARCO} /></clipPath>
    <g transform="translate(31.5)" clipPath={`url(#arco-${motivo})`} stroke={N} strokeWidth="4.5" strokeLinejoin="round" strokeLinecap="round">{MOTIVOS[motivo]}<path fill="none" strokeWidth="18" d={ARCO} /></g>
    <path fill={N} d="M0 516h21v12H0zM35 516h333v12H35zM382 516h22v12h-22z" />
  </svg>;
}
