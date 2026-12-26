import Link from "next/link";
import Acceso from "./ui/Acceso";

export const metadata = { title: "Página no encontrada", alternates: { canonical: null } };

export default function NotFound() {
  return <Acceso cerrada titulo="Página no encontrada" bajada="Puede que el enlace haya cambiado."><Link className="btn" href="/">Volver al inicio</Link></Acceso>;
}
