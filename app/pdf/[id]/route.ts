import { get } from "@vercel/blob";
import { db } from "@/lib/db";
import { requireArea } from "@/lib/auth";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const pdf = await db.material.findUnique({ where: { id: (await params).id } });
  if (!pdf) return new Response("No encontrado", { status: 404 });
  await requireArea(pdf.area);
  const file = await get(pdf.url, { access: "private" });
  if (!file?.stream) return new Response("No encontrado", { status: 404 });
  return new Response(file.stream, { headers: { "Content-Type": "application/pdf", "Cache-Control": "private, no-store" } });
}
