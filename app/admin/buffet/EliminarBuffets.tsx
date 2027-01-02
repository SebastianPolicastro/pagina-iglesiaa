"use client";
import { useState } from "react";
import Icono from "@/app/ui/Icono";
import { Aviso } from "@/app/ui/Mensajes";
import { eliminarBuffets } from "./actions";
import Dialogo from "./Dialogo";
import { useAccion } from "./usarAccion";

// Va al final de los buffets anteriores, lejos de los botones de todos los días. No se puede deshacer: siempre pregunta.
export default function EliminarBuffets({ hasta, cuantos, pedidos }: { hasta: number; cuantos: number; pedidos: number }) {
  const { guardando, error, hacer, limpiar } = useAccion();
  const [abierto, setAbierto] = useState(false);
  const cerrar = () => { setAbierto(false); limpiar(); };
  return <div className="acciones">
    <button type="button" className="btn linea chico" onClick={() => setAbierto(true)}><Icono nombre="borrar" />Eliminar todos</button>
    <Dialogo abierto={abierto} alCerrar={cerrar} titulo="Eliminar los buffets guardados">
      <h2>{cuantos === 1 ? "¿Eliminar el buffet guardado?" : `¿Eliminar los ${cuantos} buffets guardados?`}</h2>
      <p>Se {pedidos === 1 ? "borra 1 pedido" : `borran ${pedidos} pedidos`}, con sus cuentas y pagos. No se puede deshacer. La última lista de comidas queda para la próxima vez.</p>
      {error && <Aviso tono="error">{error}</Aviso>}
      <div className="acciones"><button type="button" className="btn peligro" disabled={guardando} onClick={() => hacer(() => eliminarBuffets(hasta), bien => { if (bien) cerrar(); })}>{guardando ? "Eliminando…" : "Eliminar todo"}</button><button type="button" className="btn linea" onClick={cerrar}>Volver</button></div>
    </Dialogo>
  </div>;
}
