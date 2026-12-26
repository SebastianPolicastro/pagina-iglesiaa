import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { dia, hora, parte } from "@/lib/fechas";
import { pesos } from "@/lib/buffet.mjs";
import { salir } from "../actions";
import Pestanas from "../Pestanas";
import BotonEnviar from "@/app/ui/BotonEnviar";
import Icono from "@/app/ui/Icono";
import Abrir from "./Abrir";
import Buffet from "./Buffet";
export const metadata = { title: "Buffet", robots: { index: false } };
export const dynamic = "force-dynamic";
const largo = (d: Date) => parte(d, { weekday: "long", day: "numeric", month: "long" });

// El buffet abierto o, con ?dia=, uno anterior.
export default async function PaginaBuffet({ searchParams }: { searchParams: Promise<{ dia?: string }> }) {
  await requireAdmin();
  const { dia: pedido } = await searchParams;
  if (pedido !== undefined && (typeof pedido !== "string" || !/^[\w-]{1,64}$/.test(pedido))) notFound();
  const [actual, anteriores, conMenu] = await Promise.all([
    db.buffetDay.findUnique({ where: pedido ? { id: pedido } : { open: true }, include: { items: { orderBy: { position: "asc" } }, orders: { orderBy: { number: "asc" }, include: { lines: { orderBy: { item: { position: "asc" } } } } } } }),
    db.buffetDay.findMany({ where: { open: null, orders: { some: {} } }, orderBy: { openedAt: "desc" }, take: 30, select: { id: true, openedAt: true } }),
    db.buffetDay.findFirst({ where: { items: { some: {} } }, orderBy: { openedAt: "desc" }, select: { openedAt: true } }),
  ]);
  if (pedido && !actual) notFound();
  const sumas = new Map((await db.buffetOrder.groupBy({ by: ["dayId"], where: { dayId: { in: anteriores.map(a => a.id) }, cancelledAt: null }, _count: true, _sum: { total: true, paidCash: true, paidTransfer: true } })).map(s => [s.dayId, s]));
  return <section className="panel buffet"><div className="in">
    <div className="panel-cabeza"><h1>Gestión</h1><form action={salir}><BotonEnviar className="btn linea chico" enviando="Cerrando…"><Icono nombre="salir" />Cerrar sesión</BotonEnviar></form></div>
    <Pestanas actual="buffet" />
    {pedido && !actual!.open && <a className="volver" href="/admin/buffet"><Icono nombre="anterior" />Volver al buffet</a>}
    {actual
      ? <Buffet key={actual.id} dia={{
        id: actual.id, abierto: !!actual.open, titulo: largo(actual.openedAt), viejo: !!actual.open && dia(actual.openedAt) !== dia(new Date()),
        items: actual.items.map(({ id, name, price, available }) => ({ id, name, price, available })),
        pedidos: actual.orders.map(o => ({
          id: o.id, number: o.number, name: o.name, note: o.note, total: o.total, paidCash: o.paidCash, paidTransfer: o.paidTransfer, hora: hora(o.createdAt), entregado: !!o.deliveredAt, anulado: !!o.cancelledAt,
          lines: o.lines.map(({ itemId, name, price, quantity }) => ({ itemId, name, price, quantity })),
        })),
      }} />
      : <Abrir menuAnterior={conMenu && largo(conMenu.openedAt)} />}
    {!pedido && anteriores.length > 0 && <section className="buffet-anteriores"><h2>Días anteriores</h2>
      {anteriores.map(a => {
        const s = sumas.get(a.id), vendido = s?._sum.total ?? 0, falta = vendido - (s?._sum.paidCash ?? 0) - (s?._sum.paidTransfer ?? 0), n = s?._count ?? 0;
        return <a className="item" key={a.id} href={`/admin/buffet?dia=${a.id}`}><span className="info"><b>{largo(a.openedAt)}</b><small>{n} {n === 1 ? "pedido" : "pedidos"}{falta > 0 && <>, <strong>faltan cobrar {pesos(falta)}</strong></>}</small></span><b>{pesos(vendido)}</b><Icono nombre="siguiente" /></a>;
      })}</section>}
  </div></section>;
}
