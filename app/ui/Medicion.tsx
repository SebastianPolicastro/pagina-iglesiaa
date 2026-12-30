"use client";
import { Analytics } from "@vercel/analytics/next";

// Cuenta visitas a las páginas públicas, sin cookies. Gestión, Líderes y el buffet no se miden.
export default function Medicion() {
  return <Analytics beforeSend={e => /^\/(admin|buffet|lideres|capacitaciones\/lideres)(\/|$)/.test(new URL(e.url).pathname) ? null : e} />;
}
