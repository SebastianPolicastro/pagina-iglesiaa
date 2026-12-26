import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { buffetAbierto } from "@/lib/buffet-abierto";
import { dia } from "@/lib/fechas";
import { salir } from "../actions";
import Pestanas from "../Pestanas";
import BotonEnviar from "@/app/ui/BotonEnviar";
import Icono from "@/app/ui/Icono";
import Abrir from "./Abrir";
import Buffet from "./Buffet";
export const metadata = { title: "Buffet", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PaginaBuffet() {
  await requireAdmin();
  const [actual, ultimo] = await Promise.all([
    buffetAbierto(),
    db.buffetDay.findFirst({ where: { items: { some: {} } }, orderBy: { openedAt: "desc" }, select: { id: true, openedAt: true } }),
  ]);
  return <section className="panel buffet"><div className="in">
    <div className="panel-cabeza"><h1>Gestión</h1><form action={salir}><BotonEnviar className="btn linea chico" enviando="Cerrando…"><Icono nombre="salir" />Cerrar sesión</BotonEnviar></form></div>
    <Pestanas actual="buffet" />
    {actual
      ? <Buffet key={actual.id} inicial={actual} />
      : <Abrir hayMenu={!!ultimo} deHoy={ultimo && dia(ultimo.openedAt) === dia(new Date()) ? ultimo.id : null} />}
  </div></section>;
}
