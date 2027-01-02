import Icono from "@/app/ui/Icono";
import type { Pregunta } from "@/lib/examen.mjs";

// Pregunta por pregunta: lo que contestó y, si se equivocó, la correcta. La ven la persona al terminar y Gestión.
export default function Correccion({ preguntas, respuestas }: { preguntas: Pregunta[]; respuestas: number[] }) {
  return <ol className="preguntas">{preguntas.map((p, i) => {
    const elegida = respuestas[i], bien = elegida === p.correcta;
    return <li key={i}><h2>{i + 1}. {p.texto}</h2>
      {!bien && <p className="respuesta mal"><Icono nombre="cerrar" /><span>{p.opciones[elegida] ?? "Sin contestar"}<span className="oculto"> (incorrecta)</span></span></p>}
      <p className="respuesta"><Icono nombre="listo" /><span>{p.opciones[p.correcta]}<span className="oculto"> (correcta)</span></span></p></li>;
  })}</ol>;
}
