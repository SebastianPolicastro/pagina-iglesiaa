import { db } from "@/lib/db";
import { archivoIcs } from "@/lib/agendar.mjs";
import { enlaceEncuentro, lugarCompleto, origen } from "@/lib/enlaces";

// El encuentro como archivo de calendario. "inline" deja que el iPhone ofrezca agregarlo sin pasar por Descargas.
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const e = id.length <= 40 ? await db.event.findUnique({ where: { id } }) : null;
  if (!e) return new Response("Ese encuentro ya no está en el calendario.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(archivoIcs({ ...e, place: e.place ?? lugarCompleto }, origen + enlaceEncuentro(e)), { headers: {
    "Content-Type": "text/calendar; charset=utf-8",
    "Content-Disposition": 'inline; filename="encuentro.ics"',
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex",
  } });
}
