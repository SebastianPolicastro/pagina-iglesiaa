import { isAdmin } from "@/lib/auth";
import { buffetAbierto } from "@/lib/buffet-abierto";
export const dynamic = "force-dynamic";

// Lo que consulta la pantalla cada pocos segundos para ver lo que cargan los demás.
export async function GET() {
  const headers = { "Cache-Control": "private, no-store" };
  if (!(await isAdmin())) return new Response("No autorizado", { status: 401, headers });
  return Response.json(await buffetAbierto(), { headers });
}
