"use client";
import { upload } from "@vercel/blob/client";
import { useState } from "react";
import { guardarPdf } from "./actions";
export default function SubirPdf() {
  const [estado, setEstado] = useState("");
  async function subir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form), file = f.get("file") as File;
    try {
      setEstado("Subiendo…");
      const blob = await upload(`pdfs/${file.name}`, file, { access: "private", handleUploadUrl: "/api/subir", contentType: "application/pdf" });
      await guardarPdf(String(f.get("title")), String(f.get("area")), blob.pathname);
      form.reset(); setEstado("Listo: el material ya está publicado.");
    } catch { setEstado("No se pudo subir. Revisá que sea un PDF de hasta 25 MB y que el almacenamiento (Blob) esté configurado."); }
  }
  return <form onSubmit={subir}><h2>Subir material</h2>
    <label>Título del material<input name="title" required /></label>
    <p>¿Para quién es?</p><fieldset className="opciones">
      <label><input type="radio" name="area" value="MIEMBROS" required />Miembros</label>
      <label><input type="radio" name="area" value="LIDERES" />Líderes</label></fieldset>
    <label>Archivo PDF<input type="file" name="file" accept="application/pdf" required /></label>
    <button className="btn" disabled={estado === "Subiendo…"}>Subir material</button><p role="status">{estado}</p></form>;
}
