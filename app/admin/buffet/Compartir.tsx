"use client";
import { useState } from "react";

export default function Compartir({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);
  const mandar = async () => {
    try {
      if (navigator.share) await navigator.share({ text: texto });
      else { await navigator.clipboard.writeText(texto); setCopiado(true); }
    } catch { /* cerró el cuadro de compartir */ }
  };
  return <><button type="button" className="btn linea" onClick={mandar}>Compartir las cuentas</button><span role="status">{copiado && "Copiadas. Pegalas donde quieras."}</span></>;
}
