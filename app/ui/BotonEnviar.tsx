"use client";
import type { ButtonHTMLAttributes } from "react";
import { useFormStatus } from "react-dom";

// Botón de envío que avisa que la acción está en curso y evita el doble envío.
export default function BotonEnviar({ enviando, children, className = "btn", ...resto }: ButtonHTMLAttributes<HTMLButtonElement> & { enviando: string }) {
  const { pending } = useFormStatus();
  return <button {...resto} className={className} disabled={pending}>{pending ? enviando : children}</button>;
}
