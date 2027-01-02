"use client";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAccion } from "@/app/admin/buffet/usarAccion";
import Icono from "@/app/ui/Icono";
import { Aviso } from "@/app/ui/Mensajes";
import { MAX_OPCIONES, MAX_PREGUNTAS } from "@/lib/examen.mjs";
import { separarPreguntas } from "@/lib/pegar.mjs";
import { guardarExamen } from "./actions";

type Pregunta = { texto: string; opciones: string[]; correcta: number };
export type Escrito = { title: string; minutes: string; ask: string; materialId: string; questions: Pregunta[] };
const VACIA: Pregunta = { texto: "", opciones: ["", "", "", ""], correcta: -1 };
const NUEVO: Escrito = { title: "", minutes: "30", ask: "", materialId: "", questions: [VACIA] };
// El navegador puede tener el almacenamiento bloqueado: en ese caso no hay borrador, pero todo lo demás sigue andando.
const enumerar = (ns: number[]) => new Intl.ListFormat("es").format(ns.map(String));
const intentar = <T,>(f: () => T) => { try { return f(); } catch { return null; } };

export default function Editor({ id, guardado = NUEVO, materiales }: { id: string | null; guardado?: Escrito; materiales: { id: string; nombre: string }[] }) {
  const router = useRouter(), [e, setE] = useState(guardado), [recuperado, setRecuperado] = useState(false), { guardando, error, hacer } = useAccion();
  const [pegado, setPegado] = useState(""), [aviso, setAviso] = useState("");
  const clave = `borrador-examen:${id ?? "nuevo"}`, lista = useRef<HTMLDivElement>(null);
  // Cargar un examen lleva tiempo: lo escrito queda en este dispositivo hasta guardarlo.
  useEffect(() => {
    const anterior = intentar(() => localStorage.getItem(clave));
    const escrito = anterior && intentar(() => JSON.parse(anterior) as Escrito);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- el borrador solo existe en el navegador
    if (escrito && Array.isArray(escrito.questions)) { setE(escrito); setRecuperado(true); }
  }, [clave]);
  const cambiar = (c: Partial<Escrito>) => { const nuevo = { ...e, ...c }; setE(nuevo); intentar(() => localStorage.setItem(clave, JSON.stringify(nuevo))); };
  const pregunta = (i: number, c: Partial<Pregunta>) => cambiar({ questions: e.questions.map((p, j) => j === i ? { ...p, ...c } : p) });
  const olvidar = () => { intentar(() => localStorage.removeItem(clave)); setRecuperado(false); };
  const agregar = () => { cambiar({ questions: [...e.questions, VACIA] }); requestAnimationFrame(() => lista.current?.querySelector<HTMLElement>(".pregunta:last-of-type textarea")?.focus()); };
  // Lo pegado se suma a lo que ya estaba escrito. No se guarda nada hasta tocar "Guardar examen".
  const separar = () => {
    const halladas = separarPreguntas(pegado), antes = e.questions.filter(p => p.texto.trim() || p.opciones.some(o => o.trim())), entran = halladas.slice(0, MAX_PREGUNTAS - antes.length);
    if (!halladas.length) return setAviso("No se encontró ninguna pregunta en el texto.");
    const largas = entran.flatMap((p, i) => p.opciones.length > MAX_OPCIONES ? [antes.length + i + 1] : []);
    cambiar({ questions: [...antes, ...entran.map(({ texto, opciones, correcta }) => ({ texto: texto.slice(0, 500), opciones: opciones.length ? opciones.slice(0, MAX_OPCIONES).map(o => o.slice(0, 300)) : VACIA.opciones, correcta: correcta < MAX_OPCIONES ? correcta : -1 }))] });
    setPegado("");
    setAviso([`${entran.length === 1 ? "Se agregó 1 pregunta" : `Se agregaron ${entran.length} preguntas`}. Revisalas antes de guardar.`, largas.length && `Quedaron solo las primeras ${MAX_OPCIONES} opciones en: ${enumerar(largas)}.`, entran.length < halladas.length && `No entraron ${halladas.length - entran.length}: el máximo es ${MAX_PREGUNTAS}.`].filter(Boolean).join(" "));
  };
  const sinMarcar = e.questions.flatMap((p, i) => p.opciones[p.correcta]?.trim() ? [] : [i + 1]);
  const guardar = (ev: React.FormEvent) => {
    ev.preventDefault();
    hacer(async () => { const r = await guardarExamen(id, e); if (r.id) { intentar(() => localStorage.removeItem(clave)); router.push(`/admin/examenes/${r.id}`); } return r; });
  };
  return <form className="formulario panel-form examen-editor" onSubmit={guardar}>
    {recuperado && <div role="status" className="aviso listo"><span>Recuperamos lo que habías escrito sin guardar.</span><button className="btn texto" type="button" onClick={() => { olvidar(); setE(guardado); }}>Descartar</button></div>}
    <div className="campo"><label htmlFor="examen-titulo">Título</label><input id="examen-titulo" value={e.title} onChange={x => cambiar({ title: x.target.value })} maxLength={160} required /></div>
    <div className="examen-numeros">
      <div className="campo"><label htmlFor="examen-minutos">Tiempo, en minutos</label><input id="examen-minutos" type="number" inputMode="numeric" min={1} max={300} value={e.minutes} onChange={x => cambiar({ minutes: x.target.value })} required /></div>
      <div className="campo"><label htmlFor="examen-cuantas">Preguntas por persona</label><input id="examen-cuantas" type="number" inputMode="numeric" min={1} max={MAX_PREGUNTAS} placeholder="Todas" value={e.ask} onChange={x => cambiar({ ask: x.target.value })} /></div></div>
    <div className="campo"><label htmlFor="examen-material">¿De qué material es? (opcional)</label><select id="examen-material" value={e.materialId} onChange={x => cambiar({ materialId: x.target.value })}><option value="">Ninguno</option>{materiales.map(m => <option key={m.id} value={m.id}>{m.nombre}</option>)}</select></div>
    <details className="examen-pegar"><summary className="btn linea">Pegar todas las preguntas juntas</summary>
      <div className="campo"><label htmlFor="examen-pegado">Preguntas con sus opciones</label>
        <textarea id="examen-pegado" rows={10} value={pegado} onChange={x => setPegado(x.target.value)} placeholder={"1. ¿Quién construyó el arca?\na) Moisés\nb) Noé *\n\n2. ¿Cuántos evangelios hay?\na) Tres\nb) Cuatro *"} /><small>Si ponés un * al lado de la correcta, ya queda marcada.</small></div>
      <button className="btn" type="button" disabled={!pegado.trim()} onClick={separar}>Separar preguntas</button>
      <p role="status">{aviso}{aviso && sinMarcar.length > 0 && ` Falta marcar la correcta en: ${enumerar(sinMarcar)}.`}</p></details>
    <p className="suave">Marcá la opción correcta. A cada persona le salen en otro orden.</p>
    <div ref={lista} className="examen-preguntas">{e.questions.map((p, i) => <fieldset className="pregunta" key={i}><legend>Pregunta {i + 1}</legend>
      {e.questions.length > 1 && <button className="btn texto quitar" type="button" aria-label={`Quitar la pregunta ${i + 1}`} onClick={() => cambiar({ questions: e.questions.filter((_, j) => j !== i) })}>Quitar</button>}
      <textarea rows={2} maxLength={500} aria-label={`Texto de la pregunta ${i + 1}`} value={p.texto} onChange={x => pregunta(i, { texto: x.target.value })} />
      {p.opciones.map((o, j) => <div className="opcion" key={j}><input type="radio" name={`correcta-${i}`} checked={p.correcta === j} onChange={() => pregunta(i, { correcta: j })} aria-label={`La opción ${j + 1} es la correcta`} />
        <input type="text" maxLength={300} value={o} placeholder={`Opción ${j + 1}`} aria-label={`Opción ${j + 1} de la pregunta ${i + 1}`} onChange={x => pregunta(i, { opciones: p.opciones.map((y, k) => k === j ? x.target.value : y) })} /></div>)}
      {p.opciones.length < MAX_OPCIONES && <button className="btn texto" type="button" onClick={() => pregunta(i, { opciones: [...p.opciones, ""] })}>Agregar opción</button>}</fieldset>)}</div>
    {e.questions.length < MAX_PREGUNTAS && <button className="btn linea" type="button" onClick={agregar}><Icono nombre="mas" />Agregar pregunta</button>}
    {error && <Aviso tono="error">{error}</Aviso>}
    <div className="acciones"><button className="btn" disabled={guardando}>{guardando ? "Guardando…" : "Guardar examen"}</button><a className="btn linea" href={id ? `/admin/examenes/${id}` : "/admin/examenes"} onClick={olvidar}>Cancelar</a></div>
  </form>;
}
