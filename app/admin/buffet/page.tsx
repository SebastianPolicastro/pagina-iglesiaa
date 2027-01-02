import { after } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { borrarPedidosViejos, buffetAbierto } from "@/lib/buffet-abierto";
import { codigoPara } from "@/lib/buffet-acceso";
import { desdeCuandoReabrir } from "@/lib/buffet.mjs";
import { salir } from "../actions";
import Pestanas from "../Pestanas";
import BotonEnviar from "@/app/ui/BotonEnviar";
import Icono from "@/app/ui/Icono";
import Abrir from "./Abrir";
import Anteriores from "./Anteriores";
import Buffet from "./Buffet";
export const metadata = { title: "Buffet", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function PaginaBuffet() {
  await requireAdmin();
  after(() => borrarPedidosViejos().catch(error => console.error("No se pudieron borrar los pedidos viejos", error)));
  const [actual, ultimo] = await Promise.all([
    buffetAbierto(),
    db.buffetDay.findFirst({ where: { items: { some: {} } }, orderBy: { openedAt: "desc" }, select: { id: true, openedAt: true, closedAt: true, _count: { select: { orders: true } } } }),
  ]);
  return <section className={`panel buffet${actual ? " atendiendo" : ""}`}><div className="in">
    {/* Con el buffet abierto no van las pestañas de Gestión, solo "Volver a Gestión": así hay un solo menú y los pedidos se ven sin bajar */}
    {actual
      ? <><h1 className="oculto">Gestión</h1><Buffet key={actual.id} inicial={actual} codigo={await codigoPara(actual.id)} /></>
      : <><div className="panel-cabeza"><h1>Gestión</h1><form action={salir}><BotonEnviar className="btn linea chico" enviando="Cerrando…"><Icono nombre="salir" />Cerrar sesión</BotonEnviar></form></div>
        <Pestanas actual="buffet" />
        <Abrir hayMenu={!!ultimo} reciente={ultimo?.closedAt && ultimo._count.orders > 0 && ultimo.closedAt > desdeCuandoReabrir() ? ultimo.id : null} /><Anteriores /></>}
  </div></section>;
}
