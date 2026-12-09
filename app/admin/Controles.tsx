"use client";
export function Confirmar({ mensaje, children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { mensaje: string }) {
  return <button {...p} onClick={e => { if (!confirm(mensaje)) e.preventDefault(); }}>{children}</button>;
}
export function Todos() {
  return <label className="todos"><input type="checkbox" onChange={e => {
    const c = e.currentTarget;
    c.form?.querySelectorAll<HTMLInputElement>("input[name=ids]").forEach(i => (i.checked = c.checked));
  }} /> Seleccionar todo</label>;
}
