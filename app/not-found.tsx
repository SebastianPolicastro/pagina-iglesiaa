import Link from "next/link";
import Acceso from "./ui/Acceso";

export const metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return <Acceso cerrada titulo="No encontramos esa página" bajada="Puede que el enlace haya cambiado."><Link className="btn" href="/">Volver al inicio</Link></Acceso>;
}
