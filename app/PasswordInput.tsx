"use client";

import { useState, type InputHTMLAttributes } from "react";
import Icono from "./ui/Icono";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export default function PasswordInput(props: Props) {
  const [visible, setVisible] = useState(false);

  return <span className="password-field">
    <input {...props} type={visible ? "text" : "password"} />
    <button
      className="password-toggle"
      type="button"
      aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
      onClick={() => setVisible((value) => !value)}
    ><Icono nombre={visible ? "ocultar" : "ver"} /></button>
  </span>;
}
