import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { preguntasDe } from "@/lib/turno";
import Icono from "@/app/ui/Icono";
import Editor from "../../Editor";
import { materialesParaElegir } from "../../materiales";
export const metadata = { title: "Editar examen", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function EditarExamen({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const e = /^[\w-]{1,64}$/.test(id) ? await db.exam.findUnique({ where: { id } }) : null;
  if (!e) notFound();
  const materiales = await materialesParaElegir();
  return <section className="panel"><div className="in panel-editar"><a className="volver" href={`/admin/examenes/${id}`}><Icono nombre="anterior" />Volver al examen</a>
    <h1>Editar examen</h1><Editor id={id} materiales={materiales} guardado={{ title: e.title, minutes: String(e.minutes), ask: String(e.ask ?? ""), materialId: materiales.some(m => m.id === e.materialId) ? e.materialId! : "", questions: preguntasDe(e) }} /></div></section>;
}
