import { Readable } from "node:stream";
import { requireAdmin } from "@/lib/auth";
import { copiaParaBajar } from "@/lib/copias";

// Baja la última copia de seguridad con los PDF, en un solo archivo.
export async function GET() {
  await requireAdmin();
  const copia = await copiaParaBajar();
  if (!copia) return new Response("Todavía no hay ninguna copia guardada.", { status: 404 });
  return new Response(Readable.toWeb(Readable.from(copia.archivo)) as ReadableStream, { headers: { "Content-Type": "application/zip", "Content-Disposition": `attachment; filename="${copia.nombre}"`, "Cache-Control": "no-store" } });
}
