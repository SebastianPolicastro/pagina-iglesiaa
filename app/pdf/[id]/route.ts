import { get } from "@vercel/blob";
import { db } from "@/lib/db";
import { requireArea } from "@/lib/auth";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = (await params).id;
  if (!/^[\w-]{1,64}$/.test(id)) return new Response("No encontrado", { status: 404 });
  const pdf = await db.material.findUnique({ where: { id } });
  if (!pdf) return new Response("No encontrado", { status: 404 });
  await requireArea(pdf.area);
  const file = await get(pdf.url, { access: "private" });
  if (!file?.stream) return new Response("No encontrado", { status: 404 });
  return new Response(file.stream, { headers: { "Content-Type": "application/pdf", "Content-Disposition": "inline", "X-Content-Type-Options": "nosniff", "Cache-Control": "private, no-store" } });
}
