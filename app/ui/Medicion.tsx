"use client";
import { Analytics } from "@vercel/analytics/next";

// Cuenta visitas a las páginas públicas, sin cookies. Gestión y Líderes no se miden. Está avisado en /privacidad.
export default function Medicion() {
  return <Analytics beforeSend={e => /^\/(admin|lideres|capacitaciones\/lideres)(\/|$)/.test(new URL(e.url).pathname) ? null : e} />;
}
