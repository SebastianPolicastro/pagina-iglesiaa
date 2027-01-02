"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Dialogo from "@/app/admin/buffet/Dialogo";
import { Aviso } from "@/app/ui/Mensajes";

const reloj = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
export default function Rendir({ titulo, preguntas, inicial, restante }: { titulo: string; preguntas: { texto: string; opciones: string[] }[]; inicial: number[]; restante: number }) {
  const [respuestas, setRespuestas] = useState(inicial), [segundos, setSegundos] = useState(() => Math.max(0, Math.ceil(restante / 1000)));
  const [confirmando, setConfirmando] = useState(false), [entregando, setEntregando] = useState(false), [sinSenal, setSinSenal] = useState(false);
  const envio = useRef({ respuestas: inicial, entregar: false, pendiente: false, enCurso: false });
  // Va de a un envío por vez y siempre con todo lo marcado. Sin señal, insiste hasta que llegue.
  const mandar = useCallback(async () => {
    const e = envio.current;
    e.pendiente = true;
    if (e.enCurso) return;
    e.enCurso = true;
    while (e.pendiente) {
      e.pendiente = false;
      try {
        const r = await fetch("/examen/turno", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ respuestas: e.respuestas, entregar: e.entregar }), signal: AbortSignal.timeout(10_000) });
        if (r.status === 401 || (r.ok && (await r.json()).terminado)) { history.scrollRestoration = "manual"; location.reload(); return; }
        if (!r.ok) throw new Error(String(r.status));
        setSinSenal(false);
      } catch { setSinSenal(true); e.pendiente = true; await new Promise(listo => setTimeout(listo, 3000)); }
    }
    e.enCurso = false;
  }, []);
  const entregar = useCallback(() => { envio.current.entregar = true; setConfirmando(false); setEntregando(true); void mandar(); }, [mandar]);
  const elegir = (i: number, opcion: number) => {
    const nuevas = respuestas.map((r, j) => j === i ? opcion : r);
    envio.current.respuestas = nuevas; setRespuestas(nuevas); void mandar();
  };
  useEffect(() => {
    const fin = Date.now() + restante;
    const medir = () => { const s = Math.max(0, Math.ceil((fin - Date.now()) / 1000)); setSegundos(s); if (!s) { clearInterval(cada); entregar(); } };
    const cada = setInterval(medir, 500);
    return () => clearInterval(cada);
  }, [restante, entregar]);

  const faltan = respuestas.filter(r => r < 0).length, aviso = segundos <= 60 ? "Queda menos de un minuto" : segundos <= 300 ? "Quedan menos de cinco minutos" : "";
  return <section className="panel-examen"><div className="in rendir">
    <h1>{titulo}</h1>
    <div className={`examen-barra${segundos <= 60 ? " poco" : ""}`}><span role="timer">Quedan <b>{reloj(segundos)}</b></span><span>{respuestas.length - faltan} de {respuestas.length}<span className="oculto"> contestadas</span></span><span className="oculto" role="status">{aviso}</span></div>
    {sinSenal && <Aviso tono="error">{entregando ? "No hay señal. No cierres esta página: se entrega sola cuando vuelva." : "No hay señal. Seguí contestando sin cerrar la página: se guarda solo cuando vuelva."}</Aviso>}
    <div className="preguntas">{preguntas.map((p, i) => <fieldset className="opciones" key={i} disabled={entregando}><legend>{i + 1}. {p.texto}</legend>
      {p.opciones.map((o, j) => <label key={j}><input type="radio" name={`p${i}`} checked={respuestas[i] === j} onChange={() => elegir(i, j)} /><span>{o}</span></label>)}</fieldset>)}</div>
    <button className="btn" type="button" disabled={entregando} onClick={() => setConfirmando(true)}>{entregando ? "Entregando…" : "Entregar"}</button>
    <Dialogo abierto={confirmando} alCerrar={() => setConfirmando(false)} titulo="Entregar el examen"><h2>¿Entregar el examen?</h2>
      <p>{faltan > 0 && `${faltan === 1 ? "Te falta 1 pregunta" : `Te faltan ${faltan} preguntas`}. `}Después no vas a poder cambiar nada.</p>
      <div className="acciones"><button className="btn" type="button" onClick={entregar}>Entregar</button><button className="btn linea" type="button" onClick={() => setConfirmando(false)}>Seguir</button></div></Dialogo>
  </div></section>;
}
