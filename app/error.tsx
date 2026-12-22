"use client";
import Acceso from "./ui/Acceso";

export default function ErrorPagina({ retry }: { error: unknown; retry: () => void }) {
  return <Acceso cerrada titulo="No pudimos cargar esta página" bajada="Puede ser un problema momentáneo. Probá de nuevo en unos segundos.">
    <button className="btn" type="button" onClick={() => retry()}>Volver a intentar</button></Acceso>;
}
