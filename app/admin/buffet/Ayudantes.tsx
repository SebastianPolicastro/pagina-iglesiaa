"use client";
import { useEffect, useState } from "react";

// El código va después del "#": el navegador no lo manda al servidor, así que no queda en registros ni estadísticas.
export default function Ayudantes({ codigo, alCompartir, alVolver }: { codigo: string; alCompartir: (enlace: string) => void; alVolver: () => void }) {
  const [dibujo, setDibujo] = useState(""), enlace = `${location.origin}/buffet#${codigo}`;
  useEffect(() => { let vivo = true; void import("uqr").then(({ renderSVG }) => { if (vivo) setDibujo(renderSVG(enlace)); }, () => undefined); return () => { vivo = false; }; }, [enlace]);
  return <div className="ayudantes">
    <h2>Sumar ayudantes</h2>
    <p>Que escaneen este código con la cámara de su teléfono. No necesitan cuenta.</p>
    <div className="qr" role="img" aria-label="Código para entrar al buffet" dangerouslySetInnerHTML={{ __html: dibujo }} />
    <p>Pueden tomar pedidos, cobrar y marcar la cocina. No ven el resto de Gestión, y el código deja de servir al cerrar el buffet.</p>
    <div className="acciones"><button type="button" className="btn" onClick={() => alCompartir(enlace)}>Mandar el enlace</button><button type="button" className="btn linea" onClick={alVolver}>Volver</button></div>
  </div>;
}
