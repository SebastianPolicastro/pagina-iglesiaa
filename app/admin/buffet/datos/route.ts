import { db } from "@/lib/db";
import { buffetAbierto } from "@/lib/buffet-abierto";
import { quienAtiende } from "@/lib/buffet-acceso";
export const dynamic = "force-dynamic";

// Lo que consulta la pantalla cada pocos segundos para ver lo que hacen los demás.
// Si manda la versión que ya tiene y nada cambió, se responde vacío: no gasta datos del teléfono ni lee los pedidos.
export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" };
  if (!(await quienAtiende())) return new Response("No autorizado", { status: 401, headers });
  const q = new URL(request.url).searchParams;
  if (q.has("rev")) {
    const d = await db.buffetDay.findUnique({ where: { open: true }, select: { id: true, rev: true } });
    if (d && d.id === q.get("dia") && String(d.rev) === q.get("rev")) return new Response(null, { status: 204, headers });
  }
  return Response.json(await buffetAbierto(), { headers });
}
