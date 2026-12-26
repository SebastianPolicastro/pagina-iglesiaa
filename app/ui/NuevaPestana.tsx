// Va dentro de los enlaces que se abren aparte: quien usa un lector de pantalla se entera antes de tocar.
export const APARTE = " (se abre en otra pestaña)";
export default function NuevaPestana() { return <span className="oculto">{APARTE}</span>; }
