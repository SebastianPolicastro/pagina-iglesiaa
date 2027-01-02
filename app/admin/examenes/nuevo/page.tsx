import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import Icono from "@/app/ui/Icono";
import Editor from "../Editor";
import { materialesParaElegir } from "../materiales";
export const metadata = { title: "Nuevo examen", robots: { index: false } };
export const dynamic = "force-dynamic";
export default async function NuevoExamen() {
  await requireAdmin();
  return <section className="panel"><div className="in panel-editar"><Link className="volver" href="/admin/examenes"><Icono nombre="anterior" />Exámenes</Link>
    <h1>Nuevo examen</h1><Editor id={null} materiales={await materialesParaElegir()} /></div></section>;
}
