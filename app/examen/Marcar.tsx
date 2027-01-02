"use client";
import { useEffect } from "react";
import { anotar } from "@/app/capacitaciones/[area]/marcas";

// Al terminar, el botón de Capacitaciones pasa a decir "Examen realizado" en este dispositivo.
export default function Marcar({ clave }: { clave: string }) {
  useEffect(() => anotar(clave, { hecho: true }), [clave]);
  return null;
}
