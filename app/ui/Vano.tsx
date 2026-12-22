import Icono from "./Icono";

// Una puerta entreabierta: el vano está iluminado y la hoja gira sobre su bisagra. Cerrada, muestra un candado.
export default function Vano({ cerrado = false }: { cerrado?: boolean }) {
  return <span className={`vano${cerrado ? " cerrado" : ""}`} aria-hidden="true"><span className="hoja">{cerrado && <Icono nombre="candado" />}</span></span>;
}
