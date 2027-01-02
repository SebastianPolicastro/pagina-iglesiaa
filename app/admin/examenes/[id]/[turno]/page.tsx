import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { aciertos, estadoDe } from "@/lib/examen.mjs";
import { preguntasDe } from "@/lib/turno";
import Correccion from "@/app/examen/Correccion";
import Icono from "@/app/ui/Icono";
export const metadata = { title: "Respuestas", robots: { index: false } };
export const dynamic = "force-dynamic";

// Lo que contestó una persona, para ver en qué se equivocó.
export default async function Respuestas({ params }: { params: Promise<{ id: string; turno: string }> }) {
  await requireAdmin();
  const { id, turno } = await params;
  const t = [id, turno].every(x => /^[\w-]{1,64}$/.test(x)) ? await db.examTurn.findFirst({ where: { id: turno, examId: id }, include: { exam: { select: { title: true } } } }) : null;
  if (!t || estadoDe(t) !== "terminado") notFound();
  const preguntas = preguntasDe(t);
  return <section className="panel"><div className="in rendir">
    <a className="volver" href={`/admin/examenes/${id}`}><Icono nombre="anterior" />{t.exam.title}</a>
    <h1>{t.name}</h1>
    <p className="examen-nota"><b>{aciertos(preguntas, t.answers)} de {preguntas.length}</b></p>
    <Correccion preguntas={preguntas} respuestas={t.answers} />
  </div></section>;
}
