// Recorre el sitio en marcha como lo haría una persona sin permiso. Solo corre contra una copia local con datos de prueba.
// Uso: SITIO=http://localhost:3000 DATABASE_URL=… LIDERES_CLAVE=… ADMIN_EMAIL=… ADMIN_CLAVE=… npm run test:e2e
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";

const { SITIO = "http://localhost:3000", DATABASE_URL = "", LIDERES_CLAVE = "", ADMIN_EMAIL = "", ADMIN_CLAVE = "" } = process.env;
const esLocal = (url) => { try { return ["localhost", "127.0.0.1"].includes(new URL(url).hostname); } catch { return false; } };
if (!esLocal(SITIO) || !esLocal(DATABASE_URL)) throw new Error("Estas pruebas escriben datos: solo se permiten contra un sitio y una base locales.");

const db = new PrismaClient();
const marca = `prueba-${process.pid}`;
let lideres, publico;
before(async () => {
  await db.loginAttempt.deleteMany();
  lideres = await db.material.create({ data: { title: `${marca} líderes`, area: "LIDERES", url: `pdfs/${marca}-l.pdf` } });
  publico = await db.material.create({ data: { title: `${marca} miembros`, area: "MIEMBROS", url: `pdfs/${marca}-m.pdf` } });
});
after(async () => {
  await db.material.deleteMany({ where: { title: { startsWith: marca } } });
  await db.post.deleteMany({ where: { title: { startsWith: marca } } });
  await db.loginAttempt.deleteMany();
  await db.$disconnect();
});

// Una persona con su propio navegador: guarda sus cookies y su dirección de internet.
let ultimaIp = 0;
const persona = (ip = `10.9.0.${++ultimaIp}`) => {
  const cookies = new Map();
  const ir = async (ruta, opciones = {}) => {
    const r = await fetch(new URL(ruta, SITIO), { redirect: "manual", ...opciones, headers: { "x-forwarded-for": ip, cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join("; "), ...opciones.headers } });
    for (const c of r.headers.getSetCookie()) { const [, k, v] = /^([^=]+)=([^;]*)/.exec(c); if (v) cookies.set(k, v); else cookies.delete(k); }
    return r;
  };
  // Envía el formulario que contiene `campo`, igual que un navegador sin JavaScript.
  const enviar = async (ruta, campo, datos) => {
    const html = await (await ir(ruta)).text();
    const form = html.match(/<form[\s\S]*?<\/form>/g)?.find((f) => f.includes(`name="${campo}"`));
    assert.ok(form, `No está el formulario con ${campo} en ${ruta}`);
    const cuerpo = new FormData();
    for (const [input] of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
      const nombre = /name="([^"]*)"/.exec(input)?.[1], valor = /value="([^"]*)"/.exec(input)?.[1] ?? "";
      if (nombre) cuerpo.append(nombre, valor.replaceAll("&quot;", '"').replaceAll("&amp;", "&"));
    }
    for (const [k, v] of Object.entries(datos)) cuerpo.append(k, v);
    return ir(ruta, { method: "POST", body: cuerpo, headers: { origin: new URL(SITIO).origin } });
  };
  return { cookies, ir, enviar, comoLider: (clave = LIDERES_CLAVE) => enviar("/lideres", "clave", { clave }), comoAdmin: (password = ADMIN_CLAVE) => enviar("/admin/login", "password", { email: ADMIN_EMAIL, password }) };
};
const destino = (r) => (r.headers.get("location") ?? "").replace(SITIO, "");

test("sin sesión no se entra a gestión, a líderes ni a sus PDF", async () => {
  const p = persona();
  for (const ruta of ["/admin", "/admin?tab=registro", "/admin/buffet", "/admin/buffet?dia=x", `/admin/editar/material/${lideres.id}`]) assert.match(destino(await p.ir(ruta)), /\/admin\/login$/, ruta);
  for (const ruta of ["/capacitaciones/lideres", `/capacitaciones/lideres/${lideres.id}`, `/pdf/${lideres.id}`, `/api/pdf/${lideres.id}`]) assert.match(destino(await p.ir(ruta)), /\/lideres$/, ruta);
  assert.equal((await p.ir("/api/subir", { method: "POST", body: "{}" })).status, 401);
});

test("un material de líderes no se abre ni muestra su título desde otra área", async () => {
  const r = await persona().ir(`/capacitaciones/miembros/${lideres.id}`);
  assert.equal(r.status, 404);
  assert.doesNotMatch(await r.text(), new RegExp(marca));
  const cerrado = await persona().ir(`/capacitaciones/lideres/${lideres.id}`);
  assert.doesNotMatch(await cerrado.text(), new RegExp(marca));
});

test("una cookie inventada no abre nada", async () => {
  const p = persona();
  const falso = `${Buffer.from('{"alg":"none"}').toString("base64url")}.${Buffer.from('{"role":"admin","sub":"x","jti":"x"}').toString("base64url")}.`;
  const r = await p.ir("/admin", { headers: { cookie: `admin=${falso}; lider=${falso}` } });
  assert.match(destino(r), /\/admin\/login$/);
});

test("la clave de líderes abre líderes, pero no gestión", async () => {
  const p = persona();
  assert.match(destino(await p.comoLider()), /\/capacitaciones\/lideres$/);
  assert.equal((await p.ir("/capacitaciones/lideres")).status, 200);
  assert.match(destino(await p.ir("/admin")), /\/admin\/login$/);
  assert.equal((await p.ir("/api/subir", { method: "POST", body: "{}" })).status, 401);
  // La cookie de líderes puesta en el lugar de la de gestión tampoco sirve.
  p.cookies.set("admin", p.cookies.get("lider"));
  assert.match(destino(await p.ir("/admin")), /\/admin\/login$/);
});

test("la clave de líderes entra con mayúsculas o minúsculas, y una distinta no", async () => {
  const conInicial = LIDERES_CLAVE[0].toUpperCase() + LIDERES_CLAVE.slice(1);
  for (const clave of [LIDERES_CLAVE.toUpperCase(), LIDERES_CLAVE.toLowerCase(), conInicial]) assert.match(destino(await persona().comoLider(clave)), /\/capacitaciones\/lideres$/);
  for (const clave of [`${LIDERES_CLAVE}x`, LIDERES_CLAVE.slice(1)]) assert.match(destino(await persona().comoLider(clave)), /error=1$/);
});

test("que entre un líder no saca a los demás", async () => {
  const [a, b] = [persona(), persona()];
  await a.comoLider(); await b.comoLider();
  assert.equal((await b.ir("/capacitaciones/lideres")).status, 200);
  assert.equal((await a.ir("/capacitaciones/lideres")).status, 200, "la primera persona perdió su sesión");
});

test("una sesión cerrada desde la base deja de servir en el momento", async () => {
  const p = persona();
  await p.comoLider();
  await db.authSession.updateMany({ where: { role: "lider", revokedAt: null }, data: { revokedAt: new Date() } });
  assert.match(destino(await p.ir("/capacitaciones/lideres")), /\/lideres$/);
});

test("muchos intentos a la vez no esquivan el límite de claves", async () => {
  const p = persona();
  const html = await Promise.all(Array.from({ length: 20 }, () => p.comoLider("incorrecta")));
  assert.ok(html.every((r) => destino(r).includes("error=")));
  assert.ok(html.filter((r) => destino(r).endsWith("error=1")).length <= 5, "se probaron más claves de las permitidas");
  assert.doesNotMatch(destino(await p.comoLider()), /capacitaciones/, "debería seguir bloqueada");
  assert.match(destino(await persona().comoLider()), /capacitaciones/, "otra persona tiene que poder entrar");
});

test("gestión publica, y un texto largo con renglones no falla", async () => {
  await db.loginAttempt.deleteMany();
  const p = persona();
  assert.match(destino(await p.comoAdmin("clave-incorrecta-1")), /error=1$/);
  assert.match(destino(await p.comoAdmin()), /\/admin$/);
  const body = "renglón\n".repeat(1200).trim(); // 9.599 caracteres; con saltos dobles pasaría los 10.000
  const r = await p.enviar("/admin?tab=anuncios", "tipo", { title: `${marca} anuncio`, body: body.replaceAll("\n", "\r\n") });
  assert.match(destino(r), /ok=Guardado/);
  assert.equal((await db.post.findFirst({ where: { title: `${marca} anuncio` } })).body, body);
  const vacio = await p.enviar("/admin?tab=anuncios", "tipo", { title: "   ", body: "x" });
  assert.match(destino(vacio), /error=/, "un título en blanco tiene que avisar, no romper la página");
});

test("los materiales públicos se ven y los buscadores no entran a zonas privadas", async () => {
  const p = persona();
  assert.equal((await p.ir(`/capacitaciones/miembros/${publico.id}`)).status, 200);
  const robots = await (await p.ir("/robots.txt")).text();
  for (const zona of ["/admin", "/api/", "/pdf/"]) assert.match(robots, new RegExp(`Disallow: ${zona}`));
  assert.doesNotMatch(await (await p.ir("/sitemap.xml")).text(), /lideres/);
});
