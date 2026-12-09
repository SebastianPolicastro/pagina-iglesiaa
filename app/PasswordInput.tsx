"use client";

import { useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export default function PasswordInput(props: Props) {
  const [visible, setVisible] = useState(false);

  return <span className="password-field">
    <input {...props} type={visible ? "text" : "password"} />
    <button
      className="password-toggle"
      type="button"
      aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
      aria-pressed={visible}
      onClick={() => setVisible((value) => !value)}
    >{visible ? "Ocultar" : "Mostrar"}</button>
  </span>;
}
