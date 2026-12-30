import { redirect } from "next/navigation";
import Buffet from "@/app/admin/buffet/Buffet";
import Acceso from "@/app/ui/Acceso";
import { buffetAbierto } from "@/lib/buffet-abierto";
import { quienAtiende } from "@/lib/buffet-acceso";
import Entrar from "./Entrar";
export const metadata = { title: "Buffet", robots: { index: false } };
export const dynamic = "force-dynamic";

// La entrada de los ayudantes: la misma pantalla que en Gestión, sin cuentas, precios ni cierre.
export default async function PaginaAyudante() {
  const quien = await quienAtiende();
  if (quien?.admin) redirect("/admin/buffet");
  const actual = quien && await buffetAbierto();
  if (!actual) return <Acceso titulo="Ayudar en el buffet"><Entrar /></Acceso>;
  return <section className="panel buffet atendiendo"><div className="in"><h1 className="oculto">Ayudar en el buffet</h1><Buffet key={actual.id} inicial={actual} /></div></section>;
}
