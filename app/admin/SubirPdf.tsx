"use client";
import { upload } from "@vercel/blob/client";
import { useState } from "react";
import { guardarPdf } from "./actions";
import { AREAS } from "@/lib/areas";
import { titleSchema } from "@/lib/schemas.mjs";
export default function SubirPdf() {
  const [estado, setEstado] = useState("");
  async function subir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form), file = f.get("file") as File;
    if (!file || file.size > 25 * 1024 * 1024 || file.size < 5 || !file.name.toLowerCase().endsWith(".pdf")) { setEstado("Elegí un PDF de hasta 25 MB."); return; }
    if (!titleSchema.safeParse(f.get("title")).success) { setEstado("El título es obligatorio y admite hasta 160 caracteres."); return; }
    try {
      setEstado("Subiendo…");
      const blob = await upload(`pdfs/${crypto.randomUUID()}.pdf`, file, { access: "private", handleUploadUrl: "/api/subir", contentType: "application/pdf" });
      await guardarPdf(String(f.get("title")), String(f.get("area")), blob.pathname, String(f.get("formUrl") ?? ""));
      form.reset(); setEstado("Listo: el material ya está publicado.");
    } catch { setEstado("No se pudo subir. Revisá que sea un PDF de hasta 25 MB y que el almacenamiento (Blob) esté configurado."); }
  }
  return <form className="card" onSubmit={subir}><h2>Subir material</h2>
    <label>Título del material<input name="title" maxLength={160} required /></label>
    <p>¿Para quién es?</p><fieldset className="opciones">
      {AREAS.map((a, i) => <label key={a.id}><input type="radio" name="area" value={a.id} required={i === 0} />{a.nombre}</label>)}</fieldset>
    <label>Archivo PDF<input type="file" name="file" accept="application/pdf" required /></label>
    <label>Link del examen en Google Forms (opcional)<input type="url" name="formUrl" pattern="https://(forms\.gle/|docs\.google\.com/forms/).*" title="Pegá el link de Google Forms" /></label>
    <button className="btn" disabled={estado === "Subiendo…"}>Subir material</button><p role="status">{estado}</p></form>;
}
