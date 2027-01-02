// Recorre el sitio en marcha como lo haría una persona sin permiso. Solo corre contra una copia local con datos de prueba.
// Uso: SITIO=http://localhost:3000 DATABASE_URL=… LIDERES_CLAVE=… ADMIN_EMAIL=… ADMIN_CLAVE=… npm run test:e2e
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { SignJWT } from "jose";
import { codigoDe } from "../../lib/totp.mjs";

const { SITIO = "http://localhost:3000", DATABASE_URL = "", LIDERES_CLAVE = "", ADMIN_EMAIL = "", ADMIN_CLAVE = "" } = process.env;
const esLocal = (url) => { try { return ["localhost", "127.0.0.1"].includes(new URL(url).hostname); } catch { return false; } };
if (!esLocal(SITIO) || !esLocal(DATABASE_URL)) throw new Error("Estas pruebas escriben datos: solo se permiten contra un sitio y una base locales.");

const db = new PrismaClient();
const marca = `prueba-${process.pid}`;
let lideres, publico, buffets;
before(async () => {
  // Uno de hace 63 días y otro de hace 58, con una comida y un pedido cada uno
  const hace = (dias) => new Date(Date.now() - dias * 864e5);
  const buffet = (dias) => db.buffetDay.create({ data: { openedAt: hace(dias), closedAt: hace(dias), items: { create: { id: `${marca}-${dias}`, name: "Empanada", price: 3500 } }, orders: { create: { id: `${marca}-${dias}`, number: 1, name: "Persona de prueba", total: 3500, paidCash: 3500, createdAt: hace(dias) } } } });
  buffets = [await buffet(63), await buffet(58)];
  for (const dias of [63, 58]) await db.buffetLine.create({ data: { orderId: `${marca}-${dias}`, itemId: `${marca}-${dias}`, name: "Empanada", price: 3500, quantity: 1 } });
  await db.loginAttempt.deleteMany();
  lideres = await db.material.create({ data: { title: `${marca} líderes`, area: "LIDERES", url: `pdfs/${marca}-l.pdf` } });
  publico = await db.material.create({ data: { title: `${marca} miembros`, area: "MIEMBROS", url: `pdfs/${marca}-m.pdf` } });
});
after(async () => {
  await db.buffetOrder.deleteMany({ where: { id: { startsWith: marca } } });
  await db.buffetItem.deleteMany({ where: { id: { startsWith: marca } } });
  await db.buffetDay.deleteMany({ where: { id: { in: buffets.map((b) => b.id) } } });
  await db.material.deleteMany({ where: { title: { startsWith: marca } } });
  await db.post.deleteMany({ where: { title: { startsWith: marca } } });
  await db.event.deleteMany({ where: { title: { startsWith: marca } } });
  await db.papelera.deleteMany({ where: { titulo: { startsWith: marca } } });
  await db.admin.updateMany({ data: { totp: null, totpPendiente: null, totpPaso: null } });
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
  assert.equal((await p.ir("/admin/buffet/datos")).status, 401);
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

test("lo eliminado va a la papelera y vuelve igual; lo vencido se borra del todo", async () => {
  await db.loginAttempt.deleteMany();
  const p = persona();
  await p.comoAdmin();
  const e = await db.event.create({ data: { title: `${marca} evento`, start: new Date("2031-05-09T23:00:00Z"), end: new Date("2031-05-11T16:00:00Z"), place: "Otro lugar", note: "nota" } });
  await db.$transaction([db.papelera.create({ data: { id: e.id, tipo: "evento", titulo: e.title, datos: JSON.parse(JSON.stringify(e)), actorId: "x" } }), db.event.delete({ where: { id: e.id } })]);
  assert.doesNotMatch(await (await p.ir("/calendario?mes=2031-05")).text(), new RegExp(`${marca} evento`));
  assert.match(destino(await p.enviar("/admin?tab=papelera", "id", {})), /ok=Recuperado/);
  assert.deepEqual(await db.event.findUnique({ where: { id: e.id } }), e);
  assert.equal(await db.papelera.count({ where: { id: e.id } }), 0);
  await db.papelera.create({ data: { id: `${marca}-viejo`, tipo: "anuncio", titulo: `${marca} viejo`, datos: {}, actorId: "x", borrado: new Date(Date.now() - 31 * 864e5) } });
  await p.ir("/admin?tab=papelera");
  await new Promise((r) => setTimeout(r, 500));
  assert.equal(await db.papelera.count({ where: { id: `${marca}-viejo` } }), 0);
});

test("un encuentro de varios días se marca en cada uno y se ve en los dos meses que toca", async () => {
  const p = persona();
  await db.event.create({ data: { title: `${marca} campa`, start: new Date("2031-07-30T23:00:00Z"), end: new Date("2031-08-02T16:00:00Z"), note: "" } });
  await db.event.create({ data: { title: `${marca} vigilia`, start: new Date("2031-08-15T01:00:00Z"), end: new Date("2031-08-15T08:00:00Z"), note: "" } });
  await db.event.create({ data: { title: `${marca} finmes`, start: new Date("2031-09-01T01:00:00Z"), end: new Date("2031-09-01T04:00:00Z"), note: "" } });
  const dias = async (mes, que) => [...(await (await p.ir(`/calendario?mes=${mes}`)).text()).matchAll(new RegExp(`aria-label="(\\d+): [^"]*${marca} ${que}`, "g"))].map((x) => Number(x[1]));
  assert.deepEqual(await dias("2031-07", "campa"), [30, 31]);
  assert.deepEqual(await dias("2031-08", "campa"), [1, 2]);
  assert.deepEqual(await dias("2031-08", "vigilia"), [14]);
  assert.deepEqual(await dias("2031-08", "finmes"), [31]);
  assert.deepEqual(await dias("2031-09", "finmes"), [], "una vigilia de fin de mes no se repite en el mes siguiente");
});

test("con la verificación en dos pasos, la contraseña sola no abre Gestión y cada código sirve una vez", async () => {
  await db.loginAttempt.deleteMany();
  const p = persona(), paso = () => Math.floor(Date.now() / 30000);
  await p.comoAdmin();
  assert.match(destino(await p.enviar("/admin/verificacion", "accion", {})), /verificacion$/);
  const secreto = /<code>([A-Z2-7 ]+)<\/code>/.exec(await (await p.ir("/admin/verificacion")).text())[1].replaceAll(" ", "");
  assert.match(destino(await p.enviar("/admin/verificacion", "codigo", { codigo: "000000" })), /error=1$/);
  assert.match(destino(await p.enviar("/admin/verificacion", "codigo", { codigo: codigoDe(secreto, paso()) })), /ok=1$/);
  assert.doesNotMatch((await db.admin.findFirst({ where: { totp: { not: null } } })).totp, new RegExp(secreto), "el secreto tiene que estar cifrado");

  const q = persona();
  assert.match(destino(await q.comoAdmin()), /paso=codigo$/);
  assert.match(destino(await q.ir("/admin")), /\/admin\/login$/, "la contraseña sola no alcanza");
  q.cookies.set("admin", q.cookies.get("paso"));
  assert.match(destino(await q.ir("/admin")), /\/admin\/login$/, "la cookie del primer paso no sirve como sesión");
  q.cookies.delete("admin");
  assert.match(destino(await q.enviar("/admin/login?paso=codigo", "codigo", { codigo: "000000" })), /error=1$/);
  const codigo = codigoDe(secreto, paso() + 1);
  assert.match(destino(await q.enviar("/admin/login?paso=codigo", "codigo", { codigo })), /\/admin$/);
  assert.equal((await q.ir("/admin")).status, 200);
  const r = persona();
  await r.comoAdmin();
  assert.match(destino(await r.enviar("/admin/login?paso=codigo", "codigo", { codigo })), /error=1$/, "un código usado no sirve de nuevo");
  assert.match(destino(await persona().enviar("/admin/login?paso=codigo", "codigo", { codigo: codigoDe(secreto, paso() + 1) })), /error=vencido$/, "sin la contraseña no hay segundo paso");
});

test("los materiales públicos se ven y los buscadores no entran a zonas privadas", async () => {
  const p = persona();
  assert.equal((await p.ir(`/capacitaciones/miembros/${publico.id}`)).status, 200);
  const robots = await (await p.ir("/robots.txt")).text();
  for (const zona of ["/api/", "/pdf/"]) assert.match(robots, new RegExp(`Disallow: ${zona}`));
  for (const ruta of ["/admin/login", "/lideres"]) assert.match(await (await p.ir(ruta)).text(), /<meta name="robots" content="noindex/, ruta);
  assert.doesNotMatch(await (await p.ir("/sitemap.xml")).text(), /lideres/);
});

test("lo que se publica, se cambia o se elimina en Gestión se ve en el sitio en el momento", async () => {
  await db.loginAttempt.deleteMany();
  await db.admin.updateMany({ data: { totp: null, totpPendiente: null, totpPaso: null } });
  const p = persona(), visita = persona(), ver = async (ruta) => (await visita.ir(ruta)).text();
  await p.comoAdmin();
  const mes = "/calendario?mes=2032-03", titulo = `${marca} copia`;
  assert.doesNotMatch(await ver(mes), new RegExp(titulo));   // deja una copia guardada sin el encuentro
  await p.enviar("/admin?tab=eventos", "start", { title: titulo, start: "2032-03-10T20:00", end: "", place: "", body: "" });
  assert.match(await ver(mes), new RegExp(titulo));
  const { id } = await db.event.findFirst({ where: { title: titulo } });
  await p.enviar(`/admin/editar/evento/${id}`, "start", { title: `${titulo} cambiado`, start: "2032-03-11T20:00", end: "", place: "Otro lugar", body: "" });
  assert.match(await ver(mes), new RegExp(`${titulo} cambiado`));
  // Si termina antes de empezar no se guarda, y el aviso dice cuál es el problema
  const alReves = { title: `${marca} al revés`, start: "2032-03-12T20:00", end: "2032-03-12T19:00", place: "", body: "" };
  for (const ruta of ["/admin?tab=eventos", `/admin/editar/evento/${id}`]) assert.match(destino(await p.enviar(ruta, "start", alReves)), /error=fin/, ruta);
  assert.equal(await db.event.count({ where: { title: alReves.title } }), 0);
  await ver("/anuncios");
  await p.enviar("/admin?tab=anuncios", "tipo", { title: `${marca} aviso`, body: "x" });
  assert.match(await ver("/anuncios"), new RegExp(`${marca} aviso`));
});

test("quien ayuda en el buffet entra solo al buffet, y deja de entrar cuando se cierra", async () => {
  await db.buffetDay.updateMany({ where: { open: true }, data: { open: null, closedAt: new Date() } });
  const dia = await db.buffetDay.create({ data: { open: true } }), p = persona(), jti = `${marca}-ayuda`;
  buffets.push(dia);
  await db.authSession.create({ data: { id: jti, subject: dia.id, role: "buffet", expiresAt: new Date(Date.now() + 36e5) } });
  const token = await new SignJWT({ role: "buffet" }).setProtectedHeader({ alg: "HS256" }).setJti(jti).setSubject(dia.id).setExpirationTime("1h").sign(new TextEncoder().encode(process.env.AUTH_SECRET));
  p.cookies.set("buffet", token);
  assert.equal((await p.ir("/admin/buffet/datos")).status, 200);
  const pagina = await (await p.ir("/buffet")).text();
  assert.match(pagina, /Nuevo pedido|Falta cargar las comidas/);
  assert.doesNotMatch(pagina, /Cuentas|Sumar ayudantes|Volver a Gestión/);
  // Ni con la cookie en el lugar de la de Gestión o la de líderes se abre otra cosa
  for (const nombre of ["admin", "lider"]) p.cookies.set(nombre, token);
  for (const ruta of ["/admin", "/admin/buffet", "/admin?tab=registro"]) assert.match(destino(await p.ir(ruta)), /\/admin\/login$/, ruta);
  assert.match(destino(await p.ir("/capacitaciones/lideres")), /\/lideres$/);
  assert.equal((await p.ir("/api/subir", { method: "POST", body: "{}" })).status, 401);
  await db.buffetDay.update({ where: { id: dia.id }, data: { open: null, closedAt: new Date() } });
  assert.equal((await p.ir("/admin/buffet/datos")).status, 401);
  assert.match(await (await p.ir("/buffet")).text(), /escaneá el código/);
  await db.authSession.delete({ where: { id: jti } });
});

test("los pedidos del buffet se borran a los dos meses, y las comidas quedan", async () => {
  await db.loginAttempt.deleteMany();
  const p = persona();
  await p.comoAdmin();
  await p.ir("/admin/buffet");
  await new Promise((r) => setTimeout(r, 500));
  const quedan = async (tabla) => (await tabla.findMany({ where: { id: { in: [`${marca}-63`, `${marca}-58`] } } })).length;
  assert.equal(await db.buffetOrder.count({ where: { id: `${marca}-63` } }), 0);
  assert.equal(await quedan(db.buffetOrder), 1);
  assert.equal(await quedan(db.buffetItem), 2);
});

test("el video de introducción abre miembros y líderes, y no las otras áreas", async () => {
  const p = persona();
  await p.comoLider();
  for (const [area, tiene] of [["miembros", true], ["lideres", true], ["encuentristas", false], ["bautizantes", false]]) {
    assert.equal((await (await p.ir(`/capacitaciones/${area}`)).text()).includes("<video"), tiene, area);
  }
  const parte = await p.ir("/videos/introduccion.mp4", { headers: { range: "bytes=0-99" } });
  assert.equal(parte.status, 206);
  assert.equal((await p.ir("/videos/introduccion.webp")).status, 200);
});
