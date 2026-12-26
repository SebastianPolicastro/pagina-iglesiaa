"use client";
import { Aviso, Vacio } from "@/app/ui/Mensajes";
import { abrirBuffet } from "./actions";
import { useAccion } from "./usarAccion";

export default function Abrir({ menuAnterior }: { menuAnterior: string | null }) {
  const { guardando, error, hacer } = useAccion();
  return <Vacio titulo="El buffet está cerrado.">
    <p>{menuAnterior ? `Al abrirlo podés arrancar con el menú del ${menuAnterior} y cambiar lo que haga falta.` : "Abrilo, cargá lo que hay hoy con su precio y empezá a tomar pedidos."}</p>
    {error && <Aviso tono="error">{error}</Aviso>}
    <div className="acciones">
      {menuAnterior && <button className="btn" disabled={guardando} onClick={() => hacer(() => abrirBuffet(true))}>Abrir con ese menú</button>}
      <button className={`btn${menuAnterior ? " linea" : ""}`} disabled={guardando} onClick={() => hacer(() => abrirBuffet(false))}>{menuAnterior ? "Abrir con el menú vacío" : "Abrir el buffet de hoy"}</button>
    </div>
  </Vacio>;
}
