import { db } from "@/lib/db";
import { estadoDe, respuestasValidas } from "@/lib/examen.mjs";
import { preguntasDe, turnoActual } from "@/lib/turno";

// Guarda las respuestas a medida que se marcan y, al final, entrega. El tiempo lo controla el servidor: lo que llega tarde no cuenta.
export async function POST(request: Request) {
  const t = await turnoActual();
  if (!t || estadoDe(t) === "sin empezar") return new Response("Sin examen", { status: 401 });
  if (estadoDe(t) === "terminado") return Response.json({ terminado: true });
  let datos: { respuestas?: unknown; entregar?: unknown } | null;
  try { datos = await request.json(); } catch { datos = null; }
  const answers = datos?.respuestas;
  if (!respuestasValidas(answers, preguntasDe(t))) return new Response("Solicitud no válida", { status: 400 });
  const entregar = datos?.entregar === true;
  await db.examTurn.updateMany({ where: { id: t.id, finishedAt: null }, data: { answers, ...(entregar ? { finishedAt: new Date() } : {}) } });
  return Response.json({ terminado: entregar });
}
