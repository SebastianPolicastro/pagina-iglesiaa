"use client";
import { useState } from "react";
import { guardarPdf } from "./actions";
import Areas from "./Areas";
import Examenes from "./Examenes";
import Icono from "../ui/Icono";
import { Aviso } from "../ui/Mensajes";
const MAXIMO = 25 * 1024 * 1024;
export default function SubirPdf() {
  const [estado, setEstado] = useState(""), [archivo, setArchivo] = useState(""), [avance, setAvance] = useState(0), [tanda, setTanda] = useState(0);
  const subiendo = estado === "Subiendo…", listo = estado.startsWith("Listo");
  async function subir(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form), file = f.get("file") as File;
    if (!file || file.size > MAXIMO || file.size < 5 || !file.name.toLowerCase().endsWith(".pdf")) { setEstado("Elegí un PDF de hasta 25 MB."); return; }
    setEstado("Subiendo…"); setAvance(0);
    // Se descargan recién al subir: así Gestión abre más liviana.
    let titleSchema, upload, ordenarPdf;
    try { [{ titleSchema }, { upload }, { ordenarPdf }] = await Promise.all([import("@/lib/schemas.mjs"), import("@vercel/blob/client"), import("@/lib/ordenar-pdf")]); }
    catch { setEstado("No se pudo preparar la subida. Revisá la conexión y probá de nuevo."); return; }
    if (!titleSchema.safeParse(f.get("title")).success) { setEstado("El título es obligatorio y admite hasta 160 caracteres."); return; }
    try {
      const blob = await upload(`pdfs/${crypto.randomUUID()}.pdf`, await ordenarPdf(file, MAXIMO), { access: "private", handleUploadUrl: "/api/subir", contentType: "application/pdf", onUploadProgress: ({ percentage }) => setAvance(Math.round(percentage)) });
      await guardarPdf(String(f.get("title")), String(f.get("area")), blob.pathname, f.getAll("formUrl").map(String), String(f.get("description") ?? ""));
      form.reset(); setTanda(tanda + 1); setArchivo(""); setEstado("Listo: el material ya está publicado.");
    } catch { setEstado("No se pudo subir. Revisá la conexión y que sea un PDF de hasta 25 MB. Si pasaron varias horas desde que entraste, volvé a ingresar."); }
  }
  return <form className="formulario panel-form" onSubmit={subir} aria-busy={subiendo}><h2>Subir material</h2>
    <div className="campo"><label htmlFor="material-titulo">Título del material</label><input id="material-titulo" name="title" maxLength={160} pattern=".*\S.*" title="Escribí un título" required /></div>
    <div className="campo"><label htmlFor="material-descripcion">Descripción (opcional)</label><small id="material-descripcion-ayuda">Una introducción corta: de qué trata o cómo usarlo.</small>
      <textarea id="material-descripcion" name="description" rows={4} maxLength={1000} aria-describedby="material-descripcion-ayuda" /></div>
    <Areas />
    <div className="campo"><label htmlFor="material-archivo">Archivo PDF</label><small id="material-ayuda">Hasta 25 MB.</small>
      <div className="archivo"><b aria-hidden="true"><Icono nombre="archivo" />Elegir archivo</b><span id="material-elegido">{archivo || "Todavía no elegiste un archivo."}</span>
        <input id="material-archivo" type="file" name="file" accept="application/pdf" aria-describedby="material-ayuda material-elegido" onChange={e => setArchivo(e.currentTarget.files?.[0]?.name ?? "")} required /></div></div>
    <Examenes key={tanda} />
    <button className="btn" disabled={subiendo}>{!subiendo ? "Subir material" : avance === 0 ? "Preparando…" : avance < 100 ? `Subiendo… ${avance}%` : "Publicando…"}</button>
    {subiendo && <div className="progreso" role="status"><span className="oculto">Subiendo el archivo</span></div>}
    {estado && !subiendo && <Aviso tono={listo ? "listo" : "error"}>{estado}</Aviso>}</form>;
}
