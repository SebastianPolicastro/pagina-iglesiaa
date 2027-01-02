// Vuelve a cargar una copia de seguridad en una base vacía, con sus PDF. Si la base ya tiene datos, no los toca.
// Uso: node --env-file=.env prisma/restaurar.mjs copia-del-sitio-2027-01-31.zip   (también sirve una suelta, .json.gz: trae todo menos los PDF)
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { PrismaClient } from "@prisma/client";
import { put } from "@vercel/blob";
import { abrirZip, restaurarCopia } from "../lib/copia.mjs";
const [archivo] = process.argv.slice(2);
if (!archivo) throw new Error("Falta decir qué copia se carga.");
const contenido = readFileSync(archivo), suelta = contenido.subarray(0, 2).toString("hex") === "1f8b";
const archivos = suelta ? new Map([["datos.json", gunzipSync(contenido)]]) : abrirZip(contenido), datos = archivos.get("datos.json");
if (!datos) throw new Error("La copia no trae los datos.");
// Primero los PDF: si se corta, se vuelve a empezar sin problema. Los datos entran al final, todos juntos.
for (const [ruta, pdf] of archivos) if (ruta.startsWith("pdfs/")) { await put(ruta, pdf, { access: "private", contentType: "application/pdf", allowOverwrite: true }); console.log(ruta); }
const db = new PrismaClient();
try { for (const [tabla, filas] of Object.entries(await restaurarCopia(db, JSON.parse(datos.toString())))) console.log(`${tabla}: ${filas}`); } finally { await db.$disconnect(); }
console.log("Listo. Falta ponerle la contraseña a la cuenta: node --env-file=.env prisma/crear-admin.mjs email contraseña");
