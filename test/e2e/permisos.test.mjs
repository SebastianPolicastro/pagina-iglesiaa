// Recorre el sitio en marcha como lo haría una persona sin permiso. Solo corre contra una copia local con datos de prueba.
// El sitio se inicia con el almacén de mentira (ver almacen.cjs).
// Uso: SITIO=http://localhost:3000 DATABASE_URL=… LIDERES_CLAVE=… ADMIN_EMAIL=… ADMIN_CLAVE=… npm run test:e2e
import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { Prisma, PrismaClient } from "@prisma/client";
import { upload } from "@vercel/blob/client";
import { SignJWT } from "jose";
import { abrirZip } from "../../lib/copia.mjs";
import { codigoDe } from "../../lib/totp.mjs";

const { SITIO = "http://localhost:3000", DATABASE_URL = "", LIDERES_CLAVE = "", ADMIN_EMAIL = "", ADMIN_CLAVE = "" } = process.env;
const esLocal = (url) => { try { return ["localhost", "127.0.0.1"].includes(new URL(url).hostname); } catch { return false; } };
if (!esLocal(SITIO) || !esLocal(DATABASE_URL)) throw new Error("Estas pruebas escriben datos: solo se permiten contra un sitio y una base locales.");

const db = new PrismaClient();
const marca = `prueba-${process.pid}`;
let lideres, publico, buffets;

// El almacén de archivos, en memoria: el sitio cree que es el de Vercel (ver almacen.cjs).
const archivos = new Map(), subidos = new Map();
const subir = (ruta, datos, cuando = new Date()) => { archivos.set(ruta, datos); subidos.set(ruta, cuando); };
const almacen = createServer(async (q, r) => {
  const { pathname, searchParams } = new URL(q.url, SITIO), cuerpo = Buffer.concat(await q.toArray());
  if (q.method === "PUT") { const ruta = searchParams.get("pathname"); subir(ruta, cuerpo); return r.end(JSON.stringify({ pathname: ruta })); }
  if (q.method === "POST") { for (const ruta of JSON.parse(cuerpo).urls) archivos.delete(ruta); return r.end("{}"); }
  const prefijo = searchParams.get("prefix");
  if (prefijo) return r.end(JSON.stringify({ hasMore: false, blobs: [...archivos.keys()].filter((ruta) => ruta.startsWith(prefijo)).map((ruta) => ({ pathname: ruta, uploadedAt: subidos.get(ruta) })) }));
  const datos = archivos.get(pathname.slice(1)), [, desde, hasta] = /bytes=(\d+)-(\d+)/.exec(q.headers.range ?? "") ?? [], etag = '"1"';
  if (!datos || q.headers["if-none-match"] === etag) return r.writeHead(datos ? 304 : 404).end();
  const parte = desde ? datos.subarray(Number(desde), Number(hasta) + 1) : datos;
  r.writeHead(desde ? 206 : 200, { etag, "content-length": parte.length, ...(desde && { "content-range": `bytes ${desde}-${Number(desde) + parte.length - 1}/${datos.length}` }) }).end(parte);
});
before(async () => {
  await new Promise((listo) => almacen.listen(4010, listo));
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
  await db.auditLog.deleteMany({ where: { entityId: { in: [...buffets.map((b) => b.id), ...(await db.buffetOrder.findMany({ where: { id: { startsWith: marca } } })).map((o) => o.id)] } } });
  await db.buffetOrder.deleteMany({ where: { id: { startsWith: marca } } });
  await db.buffetItem.deleteMany({ where: { id: { startsWith: marca } } });
  await db.buffetDay.deleteMany({ where: { id: { in: buffets.map((b) => b.id) } } });
  await db.material.deleteMany({ where: { title: { startsWith: marca } } });
  await db.post.deleteMany({ where: { title: { startsWith: marca } } });
  await db.event.deleteMany({ where: { title: { startsWith: marca } } });
  await db.papelera.deleteMany({ where: { titulo: { startsWith: marca } } });
  await db.exam.deleteMany({ where: { title: { startsWith: marca } } });
  await db.admin.updateMany({ data: { totp: null, totpPendiente: null, totpPaso: null } });
  await db.loginAttempt.deleteMany();
  await db.$disconnect();
  almacen.close(); almacen.closeAllConnections();
});

// El código de cada acción está en los archivos que baja la pantalla que la usa. Cambia en cada compilación.
const acciones = {};
const codigoDeAccion = async (nombre, pantalla, ir) => {
  acciones[pantalla] ??= (async () => {
    const html = await (await ir(pantalla)).text();
    const archivos = [...new Set([...html.matchAll(/static\/chunks\/[^"'\\ ?]+\.js/g)].map(([a]) => a))];
    return (await Promise.all(archivos.map(async (a) => (await fetch(new URL(`/_next/${a}`, SITIO))).text()))).join("\n");
  })();
  const codigo = new RegExp(`"([0-9a-f]{40,})",[^"]{0,120}"${nombre}"`).exec(await acciones[pantalla])?.[1];
  assert.ok(codigo, `No se encontró la acción ${nombre}`);
  return codigo;
};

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
  // Llama a una acción igual que la pantalla. El código se busca en `pantalla`, que en el buffet es la de los ayudantes porque es pública.
  const llamar = async (ruta, pantalla, nombre, ...datos) => ir(ruta, { method: "POST", body: JSON.stringify(datos), signal: AbortSignal.timeout(15000), headers: { origin: new URL(SITIO).origin, accept: "text/x-component", "content-type": "text/plain;charset=UTF-8", "next-action": await codigoDeAccion(nombre, pantalla, ir) } });
  // Una acción del buffet: devuelve el error que se le muestra a la persona ("" si salió bien).
  const accion = async (nombre, ...datos) => {
    const r = await llamar("/admin/buffet", "/buffet", nombre, ...datos);
    const texto = await r.text();
    assert.equal(r.status, 200, `${nombre}: ${texto.slice(0, 300)}`);
    const resultado = /^1:(\{.*\})$/m.exec(texto);
    assert.ok(resultado, `${nombre} no devolvió un resultado: ${texto.slice(0, 300)}`);
    return JSON.parse(resultado[1]).error ?? "";
  };
  return { cookies, ir, enviar, llamar, accion, comoLider: (clave = LIDERES_CLAVE) => enviar("/lideres", "clave", { clave }), comoAdmin: (password = ADMIN_CLAVE) => enviar("/admin/login", "password", { email: ADMIN_EMAIL, password }) };
};
// Lo que manda un formulario al tocar su botón, sin JavaScript.
const formulario = (html, boton) => {
  const cuerpo = new FormData(), form = html.match(/<form[\s\S]*?<\/form>/g)?.find((f) => f.includes(boton));
  for (const [x] of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) cuerpo.append(/name="([^"]*)"/.exec(x)[1], (/value="([^"]*)"/.exec(x)?.[1] ?? "").replaceAll("&quot;", '"').replaceAll("&amp;", "&"));
  return cuerpo;
};
const destino = (r) => (r.headers.get("location") ?? "").replace(SITIO, "");

test("sin sesión no se entra a gestión, a líderes ni a sus PDF", async () => {
  const p = persona();
  for (const ruta of ["/admin", "/admin/examenes", "/admin/examenes/nuevo", "/admin/examenes/x", "/admin/examenes/x/editar", "/admin?tab=registro", "/admin/buffet", "/admin/buffet?dia=x", `/admin/editar/material/${lideres.id}`]) assert.match(destino(await p.ir(ruta)), /\/admin\/login$/, ruta);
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

test("un evento que se repite se carga junto, se cambia de a uno, y la serie se elimina y vuelve entera", async () => {
  await db.loginAttempt.deleteMany();
  await db.admin.updateMany({ data: { totp: null, totpPendiente: null, totpPaso: null } });
  const p = persona(), titulo = `${marca} serie`, lista = "/admin?tab=eventos", suyos = () => db.event.findMany({ where: { title: { startsWith: titulo } }, orderBy: { start: "asc" } });
  await p.comoAdmin();
  const datos = { title: titulo, start: "2034-01-08T09:30", end: "2034-01-08T11:00", place: "", body: "", repite: "mes", cada: "semana", veces: "3" };
  assert.match(destino(await p.enviar(lista, "start", datos)), /ok=Guardado%20en%203%20fechas/);
  const creados = await suyos();
  assert.deepEqual(creados.map((e) => [e.start.toISOString(), e.end - e.start]), [["2034-01-08T12:30:00.000Z", 54e5], ["2034-02-12T12:30:00.000Z", 54e5], ["2034-03-12T12:30:00.000Z", 54e5]]);
  assert.match(destino(await p.enviar(lista, "start", { ...datos, title: `${titulo} mal`, repite: "fechas", fecha0: "" })), /error=repetir/);
  await p.enviar(`/admin/editar/evento/${creados[1].id}`, "start", { title: `${titulo} cambiado`, start: "2034-02-19T10:00", end: "", place: "", body: "" });
  const cambiados = await suyos();
  assert.deepEqual(cambiados.map((e) => e.title), [titulo, `${titulo} cambiado`, titulo]);
  const busqueda = `/admin?tab=eventos&q=${encodeURIComponent(titulo)}`, html = await (await p.ir(busqueda)).text();
  assert.match(html, /Eliminar los (<!-- -->)?3/);
  assert.doesNotMatch(await (await p.ir(`${busqueda}&ver=pasados`)).text(), /Eliminar los/);
  // El botón que elimina la serie: el formulario sin JavaScript manda su código en el nombre
  const boton = html.slice(0, html.search(/Eliminar los (<!-- -->)?3/)).match(/name="\$ACTION_REF_[^"]+"/g).at(-1).slice(6, -1);
  assert.match(destino(await p.enviar(busqueda, "ids", { [boton]: "" })), /ok=Eliminados%3A%203/);
  assert.equal((await suyos()).length, 0);
  assert.match(destino(await p.enviar("/admin?tab=papelera", "id", {})), /ok=Recuperado/);
  assert.deepEqual(await suyos(), cambiados);
});

test("al compartir, el link muestra su título con el día y la hora, y abre ese encuentro o ese anuncio", async () => {
  const p = persona(), e = await db.event.create({ data: { title: `${marca} compartido`, start: new Date("2031-05-11T12:30:00Z"), note: "nota" } }), a = await db.post.create({ data: { title: `${marca} aviso compartido`, body: "Renglón uno\n\nrenglón dos" } });
  const og = (html, que) => new RegExp(`<meta property="og:${que}" content="([^"]*)"`).exec(html)?.[1];
  const evento = await (await p.ir(`/calendario/${e.id}`)).text(), anuncio = await (await p.ir(`/anuncios/${a.id}`)).text();
  assert.equal(og(evento, "title"), e.title);
  assert.equal(og(evento, "description"), "Domingo 11 de mayo, 09:30 hs. Cochabamba 3116, Boedo. nota");
  assert.equal(og(anuncio, "title"), a.title);
  assert.equal(og(anuncio, "description"), "Renglón uno renglón dos");
  for (const html of [evento, anuncio]) assert.match(og(html, "image"), /opengraph-image/);
  assert.match(await (await p.ir("/calendario?mes=2031-05")).text(), new RegExp(`href="/calendario/${e.id}"`));
  for (const ruta of ["/calendario/no-existe", "/anuncios/no-existe"]) assert.equal((await p.ir(ruta)).status, 404);
});

test("los materiales públicos se ven y los buscadores no entran a zonas privadas", async () => {
  const p = persona();
  assert.equal((await p.ir(`/capacitaciones/miembros/${publico.id}`)).status, 200);
  const robots = await (await p.ir("/robots.txt")).text();
  for (const zona of ["/api/", "/pdf/"]) assert.match(robots, new RegExp(`Disallow: ${zona}`));
  for (const ruta of ["/admin/login", "/lideres"]) assert.match(await (await p.ir(ruta)).text(), /<meta name="robots" content="noindex/, ruta);
  assert.doesNotMatch(await (await p.ir("/sitemap.xml")).text(), /lideres/);
});

test("lo que se publica, se cambia, se elimina o se recupera en Gestión se ve en el sitio en el momento", async () => {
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
  // Un material: se cambia, pasa a Líderes (deja de verse sin clave en ese mismo momento), vuelve y se elimina
  const lista = "/capacitaciones/miembros", leccion = `${marca} lección`;
  const m = await db.material.create({ data: { title: `${marca} sin copiar`, area: "MIEMBROS", url: `pdfs/${marca}-x.pdf` } });
  const editar = (area) => p.enviar(`/admin/editar/material/${m.id}`, "title", { title: leccion, area, description: "", formUrl: "" });
  await ver(lista);
  assert.match(destino(await editar("MIEMBROS")), /ok=/);
  assert.match(await ver(lista), new RegExp(leccion));
  assert.match(await ver(`${lista}/${m.id}`), new RegExp(leccion));
  await editar("LIDERES");
  assert.doesNotMatch(await ver(lista), new RegExp(leccion));
  assert.equal((await visita.ir(`${lista}/${m.id}`)).status, 404);
  await editar("MIEMBROS");
  assert.match(await ver(lista), new RegExp(leccion));
  const busqueda = `/admin?q=${encodeURIComponent(leccion)}`, eliminar = /<button[^>]* name="(\$ACTION_ID_\w+)"/.exec(await (await p.ir(busqueda)).text())[1];
  assert.match(destino(await p.enviar(busqueda, "ids", { ids: m.id, [eliminar]: "" })), /ok=Eliminados/);
  assert.doesNotMatch(await ver(lista), new RegExp(leccion));
  assert.match(destino(await p.enviar("/admin?tab=papelera", "id", {})), /ok=Recuperado/);
  assert.match(await ver(lista), new RegExp(leccion));
});

test("un PDF se sube, se publica y se lee entero o por partes; lo que no es un PDF se rechaza y se borra", async () => {
  await db.loginAttempt.deleteMany();
  archivos.clear();
  process.env.VERCEL_BLOB_API_URL = "http://localhost:4010/api";

  const p = persona(), visita = persona(), lista = "/capacitaciones/miembros", titulo = `${marca} con archivo`;
  await p.comoAdmin();
  assert.notEqual((await p.ir("/api/subir", { method: "POST", body: "{}" })).status, 503, "El sitio tiene que estar iniciado con test/e2e/almacen.cjs");
  const publicar = async (contenido) => {
    const { pathname } = await upload(`pdfs/${randomUUID()}.pdf`, new Blob([contenido]), { access: "private", contentType: "application/pdf", handleUploadUrl: new URL("/api/subir", SITIO).href, headers: { cookie: [...p.cookies].map((c) => c.join("=")).join("; ") } });
    return (await p.llamar("/admin", "/admin", "guardarPdf", titulo, "MIEMBROS", pathname, "")).status;
  };
  await visita.ir(lista);   // deja una copia guardada sin el material
  assert.equal(await publicar("esto no es un PDF"), 500);
  assert.deepEqual([...archivos.keys()].filter((ruta) => ruta.startsWith("pdfs/")), [], "lo rechazado no tiene que quedar en el almacenamiento");
  const pdf = Buffer.from(`%PDF-1.7\n${"renglón\n".repeat(500)}`);
  assert.equal(await publicar(pdf), 200);
  assert.match(await (await visita.ir(lista)).text(), new RegExp(titulo));

  const ruta = `/pdf/${(await db.material.findFirst({ where: { title: titulo } })).id}`, bytes = async (r) => Buffer.from(await r.arrayBuffer());
  const entero = await visita.ir(ruta), parte = await visita.ir(ruta, { headers: { range: "bytes=100-199" } });
  assert.deepEqual(await bytes(entero), pdf);
  assert.equal(parte.status, 206);
  assert.equal(parte.headers.get("content-range"), `bytes 100-199/${pdf.length}`);
  assert.deepEqual(await bytes(parte), pdf.subarray(100, 200));
  assert.equal((await visita.ir(ruta, { method: "HEAD" })).headers.get("content-length"), String(pdf.length));
  // El visor lo lee en la página; el botón "Descargar PDF" lo guarda con su título, también en el celular
  assert.equal(entero.headers.get("content-disposition"), "inline");
  const guardado = await visita.ir(`${ruta}?descargar`);
  assert.equal(guardado.headers.get("content-disposition"), `attachment; filename*=UTF-8''${encodeURIComponent(`${titulo}.pdf`)}`);
  assert.deepEqual(await bytes(guardado), pdf);
  assert.equal((await visita.ir(ruta, { headers: { "if-none-match": entero.headers.get("etag") } })).status, 304);
});

test("cada noche se guarda una copia, se baja desde Gestión y recupera todo en una base vacía", async (t) => {
  await db.loginAttempt.deleteMany();
  const p = persona(), pdf = Buffer.from(`%PDF-1.7\n${marca}`), hoy = `copias/${new Date().toLocaleDateString("en-CA", { timeZone: "America/Argentina/Buenos_Aires" })}.json.gz`;
  const esperarCopia = async () => { for (let i = 0; i < 50 && !archivos.has(hoy); i++) await new Promise((r) => setTimeout(r, 100)); return archivos.has(hoy); };
  // Si anoche no se pudo guardar, se guarda al ingresar a Gestión. Si hay una reciente, no se hace otra.
  archivos.clear();
  subir("copias/2026-01-01.json.gz", Buffer.from("vieja"), new Date(Date.now() - 27 * 36e5));
  await p.comoAdmin();
  assert.ok(await esperarCopia(), "al ingresar no se guardó la copia que faltaba");
  archivos.delete(hoy);
  subir("copias/2026-01-02.json.gz", Buffer.from("de anoche"), new Date(Date.now() - 20 * 36e5));
  await p.comoAdmin();
  await new Promise((r) => setTimeout(r, 1000));
  assert.ok(!archivos.has(hoy), "se hizo otra copia teniendo una reciente");

  // La de cada noche la pide Vercel. Quedan las últimas 30, y los PDF no se tocan
  archivos.clear();
  subir(publico.url, pdf);
  for (let i = 1; i <= 31; i++) subir(`copias/2026-01-${String(i).padStart(2, "0")}.json.gz`, Buffer.from("vieja"));
  const cadaNoche = (headers) => persona().ir("/api/copia", { method: "POST", headers });
  assert.equal((await cadaNoche({})).status, 400);
  assert.ok(!archivos.has(hoy));
  const perdido = await db.papelera.create({ data: { id: `${marca}-perdido`, tipo: "material", titulo: `${marca} perdido`, datos: { url: `pdfs/${marca}-no-esta.pdf` }, actorId: "x" } });
  await db.exam.create({ data: { title: `${marca} para copiar`, minutes: 5, questions: [{ texto: "¿Ñandú “con comillas”?", opciones: ["Sí", "No"], correcta: 0 }], turns: { create: { code: "CPSEG2", name: "José Ñ.", answers: [0, -1], startedAt: new Date(), deadline: new Date(), finishedAt: new Date() } } } });
  assert.equal((await cadaNoche({ "ce-type": "com.vercel.schedule.v1beta" })).status, 204);
  const copias = [...archivos.keys()].filter((ruta) => ruta.startsWith("copias/")).sort();
  assert.equal(copias.length, 30);
  assert.deepEqual([copias[0], copias.at(-1)], ["copias/2026-01-03.json.gz", hoy]);
  assert.ok(archivos.has(publico.url));

  // Solo la baja quien entra a Gestión
  const lider = persona();
  await lider.comoLider();
  for (const otro of [persona(), lider]) assert.match(destino(await otro.ir("/admin/copia")), /\/admin\/login$/);
  assert.match(await (await p.ir("/admin?tab=registro")).text(), /href="\/admin\/copia"/);
  const bajada = await p.ir("/admin/copia"), zip = Buffer.from(await bajada.arrayBuffer());
  assert.equal(bajada.headers.get("cache-control"), "no-store");
  assert.match(bajada.headers.get("content-disposition"), /^attachment; filename="copia-del-sitio-\d{4}-\d\d-\d\d\.zip"$/);
  const contenido = abrirZip(zip), datos = contenido.get("datos.json").toString(), leeme = contenido.get("LEEME.txt").toString();
  assert.deepEqual(contenido.get(publico.url), pdf);
  assert.match(leeme, new RegExp(`${publico.url}: ${publico.title}`));
  assert.match(leeme, new RegExp(`No estaban[\\s\\S]*${perdido.datos.url}`), "si falta un PDF, lo tiene que decir");
  const [{ hash }] = await db.admin.findMany(), [sesion] = await db.authSession.findMany({ where: { role: "admin", revokedAt: null } });
  for (const secreto of [hash, sesion.id, "totp"]) assert.ok(!datos.includes(secreto), "la copia no lleva contraseñas ni sesiones");

  // Se pierde todo: base nueva y almacén vacío
  const carpeta = mkdtempSync(join(tmpdir(), "copia-")), nombre = `copia_${process.pid}`, url = new URL(DATABASE_URL);
  url.pathname = nombre;
  await db.$executeRawUnsafe(`create database ${nombre}`);
  const nueva = new PrismaClient({ datasourceUrl: url.href });
  t.after(async () => { await nueva.$disconnect(); await db.$executeRawUnsafe(`drop database ${nombre} with (force)`); rmSync(carpeta, { recursive: true }); });
  const correr = async (...args) => (await promisify(execFile)(process.execPath, ["--require", "./test/e2e/almacen.cjs", ...args], { env: { ...process.env, DATABASE_URL: url.href } })).stdout;
  const deAnoche = archivos.get(hoy);
  archivos.clear();
  writeFileSync(join(carpeta, "copia.zip"), zip);
  writeFileSync(join(carpeta, "copia.json.gz"), deAnoche);
  await correr("node_modules/prisma/build/index.js", "migrate", "deploy");
  await correr("prisma/restaurar.mjs", join(carpeta, "copia.zip"));

  // Todas las tablas vuelven iguales, también las que se agreguen más adelante. Las contraseñas y las sesiones, no
  const filas = async (base, modelo) => (await base[modelo[0].toLowerCase() + modelo.slice(1)].findMany()).map((f) => JSON.stringify(f)).sort();
  for (const modelo of Object.keys(Prisma.ModelName)) {
    if (["AuthSession", "LoginAttempt", "LoginFailure"].includes(modelo)) assert.deepEqual(await filas(nueva, modelo), [], modelo);
    else if (modelo !== "Admin") assert.deepEqual(await filas(nueva, modelo), await filas(db, modelo), modelo);
  }
  assert.deepEqual(await nueva.admin.findMany(), (await db.admin.findMany()).map(({ id, email }) => ({ id, email, hash: "", totp: null, totpPendiente: null, totpPaso: null })));
  assert.deepEqual([...archivos], [[publico.url, pdf]], "los PDF tienen que volver al almacén");
  // Lo que se cargue después sigue la numeración
  const ultima = (await nueva.buffetItem.aggregate({ _max: { position: true } }))._max.position, [{ id: dayId }] = buffets;
  assert.ok((await nueva.buffetItem.create({ data: { dayId, name: "x", price: 1 } })).position > ultima);

  // Sobre una base con datos se niega y no cambia nada
  const antes = await filas(nueva, "Event");
  await assert.rejects(correr("prisma/restaurar.mjs", join(carpeta, "copia.json.gz")), /no está vacía/);
  assert.deepEqual(await filas(nueva, "Event"), antes);
  // La cuenta sigue siendo la misma: solo falta ponerle la contraseña
  await correr("prisma/crear-admin.mjs", ADMIN_EMAIL, "Otra-Clave-De-Prueba-1");
  assert.deepEqual((await nueva.admin.findMany()).map((a) => a.id), (await db.admin.findMany()).map((a) => a.id));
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

test("buffet: nadie pide de más, un reintento no duplica, y dos cobros a la vez cuentan una sola vez", async () => {
  await db.loginAttempt.deleteMany();
  await db.buffetDay.updateMany({ where: { open: true }, data: { open: null, closedAt: new Date() } });
  const dia = await db.buffetDay.create({ data: { open: true, items: { create: [{ id: `${marca}-pizza`, name: `${marca} pizza`, price: 1000, stock: 3 }, { id: `${marca}-jugo`, name: `${marca} jugo`, price: 500 }] } } });
  buffets.push(dia);
  const p = persona();
  await p.comoAdmin();
  const pedido = (id, cosas, mas = {}) => ({ id: `${marca}-${id}`, dayId: dia.id, name: `${marca} ${id}`, note: "", pago: "", lines: Object.entries(cosas).map(([c, quantity]) => ({ itemId: `${marca}-${c}`, quantity, note: "" })), ...mas });
  const ver = (id) => db.buffetOrder.findUnique({ where: { id: `${marca}-${id}` }, select: { total: true, paidCash: true, paidTransfer: true } });

  // Sin sesión no se guarda nada
  assert.match(await persona().accion("guardarPedido", pedido("intruso", { jugo: 1 })), /Se cerró tu sesión/);
  assert.equal(await ver("intruso"), null);

  // Quedan 3 y cuatro personas piden una a la vez: entran tres
  const errores = await Promise.all([1, 2, 3, 4].map((n) => p.accion("guardarPedido", pedido(`a${n}`, { pizza: 1 }))));
  assert.equal(errores.filter((e) => !e).length, 3, errores.join(" | "));
  assert.equal(errores.filter((e) => /Se terminó/.test(e)).length, 1, errores.join(" | "));
  const numeros = (await db.buffetOrder.findMany({ where: { dayId: dia.id }, orderBy: { number: "asc" } })).map((o) => o.number);
  assert.equal(new Set(numeros).size, 3);

  // El primer envío llegó, pero la respuesta se perdió: se reintenta marcando el pago
  assert.equal(await p.accion("guardarPedido", pedido("b", { jugo: 2 })), "");
  assert.equal(await p.accion("guardarPedido", pedido("b", { jugo: 2 }, { pago: "efectivo" })), "");
  assert.deepEqual(await ver("b"), { total: 1000, paidCash: 1000, paidTransfer: 0 });
  assert.equal(await db.buffetOrder.count({ where: { name: `${marca} b` } }), 1);

  // Al editar no se pierde lo cobrado, y no se pisa lo que cargó otra persona
  const antes = pedido("b", { jugo: 2 }).lines;
  assert.equal(await p.accion("guardarPedido", pedido("b", { jugo: 3 }, { antes })), "");
  assert.deepEqual(await ver("b"), { total: 1500, paidCash: 1000, paidTransfer: 0 });
  assert.match(await p.accion("guardarPedido", pedido("b", { jugo: 5 }, { antes })), /Otra persona cambió este pedido/);

  // Dos personas cobran lo que falta a la vez, una en efectivo y otra por transferencia
  const cobro = (ahora) => p.accion("marcarPago", { id: `${marca}-b`, total: 1500, antes: { paidCash: 1000, paidTransfer: 0 }, ahora });
  const cobros = await Promise.all([cobro({ paidCash: 1500, paidTransfer: 0 }), cobro({ paidCash: 1000, paidTransfer: 500 })]);
  assert.equal(cobros.filter((e) => !e).length, 1, cobros.join(" | "));
  const { paidCash, paidTransfer } = await ver("b");
  assert.equal(paidCash + paidTransfer, 1500);

  // Lo eliminado libera su lugar; si otra persona lo toma, ya no se puede recuperar
  const [uno] = await db.buffetOrder.findMany({ where: { dayId: dia.id, name: { startsWith: `${marca} a` } } });
  assert.equal(await p.accion("anularPedido", uno.id, true), "");
  assert.equal(await p.accion("guardarPedido", pedido("c", { pizza: 1 })), "");
  assert.match(await p.accion("anularPedido", uno.id, false), /No se puede recuperar/);

  // Al cerrar, no se cambia nada más y las cuentas siguen a la vista solo en Gestión
  assert.equal(await p.accion("cerrarBuffet", dia.id), "");
  assert.match(await p.accion("guardarPedido", pedido("tarde", { jugo: 1 })), /ya está cerrado/);
  const pagina = (await (await p.ir("/admin/buffet")).text()).replaceAll("<!-- -->", "");
  assert.match(pagina, /Buffets anteriores/);
  assert.match(pagina, new RegExp(`${marca} jugo</th><td>3</td><td>\\$1\\.500`));
  assert.doesNotMatch(await (await persona().ir("/buffet")).text(), /Buffets anteriores/);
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

test("eliminar los buffets guardados borra los cerrados y deja el abierto y la última lista de comidas", async () => {
  await db.loginAttempt.deleteMany();
  await db.buffetDay.updateMany({ where: { open: true }, data: { open: null, closedAt: new Date() } });
  const p = persona();
  await p.comoAdmin();
  const crear = async (id, datos) => {
    const dia = await db.buffetDay.create({ data: { ...datos, items: { create: { id: `${marca}-${id}`, name: "Empanada", price: 3500 } }, orders: { create: { id: `${marca}-${id}`, number: 1, name: "Persona de prueba", total: 3500, paidCash: 3500 } } } });
    await db.buffetLine.create({ data: { orderId: `${marca}-${id}`, itemId: `${marca}-${id}`, name: "Empanada", price: 3500, quantity: 1 } });
    buffets.push(dia);
    return dia.id;
  };
  const eliminar = async (quien, hasta) => (await quien.llamar("/admin/buffet", "/admin/buffet", "eliminarBuffets", hasta)).text();
  const pedidos = (...ids) => db.buffetOrder.count({ where: { id: { in: ids.map((i) => `${marca}-${i}`) } } });
  const cerrado = await crear("viejo", { closedAt: new Date() }), hasta = Date.now();
  await p.ir("/admin/buffet");
  await eliminar(p, "ayer");
  assert.equal(await pedidos("viejo"), 1);

  // Uno que se cerró después de mirar la pantalla no se borra
  const despues = await crear("despues", { closedAt: new Date(hasta + 1000) });
  await eliminar(p, hasta);
  assert.equal(await pedidos("viejo"), 0);
  assert.equal(await pedidos("despues"), 1);
  assert.equal(await db.buffetDay.count({ where: { id: cerrado } }), 0);

  // El último pierde los pedidos y conserva las comidas: se puede abrir con ellas, pero no seguir con él
  await eliminar(p, hasta + 1000);
  assert.equal(await pedidos("despues"), 0);
  assert.equal(await db.buffetItem.count({ where: { dayId: despues } }), 1);
  assert.equal(await db.buffetDay.count({ where: { open: null } }), 1);
  const pagina = await (await p.ir("/admin/buffet")).text();
  assert.match(pagina, /Abrir con las comidas de la última vez/);
  assert.doesNotMatch(pagina, /Seguir con el que cerraste|Buffets anteriores/);

  // Con uno abierto, ese queda entero; y quien ayuda no puede eliminar nada
  const abierto = await crear("abierto", { open: true }), otro = await crear("otro", { closedAt: new Date() }), jti = `${marca}-ayuda2`;
  await db.authSession.create({ data: { id: jti, subject: abierto, role: "buffet", expiresAt: new Date(Date.now() + 36e5) } });
  const ayudante = persona();
  ayudante.cookies.set("buffet", await new SignJWT({ role: "buffet" }).setProtectedHeader({ alg: "HS256" }).setJti(jti).setSubject(abierto).setExpirationTime("1h").sign(new TextEncoder().encode(process.env.AUTH_SECRET)));
  await eliminar(ayudante, Date.now());
  await eliminar(persona(), Date.now());
  assert.equal(await pedidos("abierto", "otro"), 2);
  await eliminar(p, Date.now());
  assert.equal(await pedidos("abierto"), 1);
  assert.equal(await pedidos("otro"), 0);
  assert.equal(await db.buffetLine.count({ where: { orderId: `${marca}-abierto` } }), 1);
  assert.ok(otro);
  await db.authSession.delete({ where: { id: jti } });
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

test("un examen se rinde una sola vez, sin ver antes las respuestas y dentro del tiempo", async () => {
  await db.loginAttempt.deleteMany();
  const resultado = async (r) => JSON.parse(/^1:(\{.*\})$/m.exec(await r.text())[1]);
  const datos = { title: `${marca} examen`, minutes: "10", ask: "3", materialId: publico.id, questions: Array.from({ length: 5 }, (_, i) => ({ texto: `Consigna ${i}`, opciones: [`acierto${i}`, `error${i}`, ""], correcta: 0 })) };
  const pantalla = "/admin/examenes/nuevo", jefe = persona();
  await jefe.comoAdmin();
  // Sin sesión de Gestión no se crea nada
  const intruso = persona(), accionGuardar = { method: "POST", body: JSON.stringify([null, datos]), headers: { origin: new URL(SITIO).origin, accept: "text/x-component", "content-type": "text/plain;charset=UTF-8", "next-action": await codigoDeAccion("guardarExamen", pantalla, jefe.ir) } };
  await intruso.ir("/examen", accionGuardar);
  assert.equal(await db.exam.count({ where: { title: datos.title } }), 0);
  const { id } = await resultado(await jefe.ir(pantalla, accionGuardar));
  assert.ok(id);
  await jefe.llamar(`/admin/examenes/${id}`, `/admin/examenes/${id}`, "crearCodigos", id, 2);
  const [uno, dos] = await db.examTurn.findMany({ where: { examId: id }, orderBy: { id: "asc" } });
  assert.ok(uno.code && dos.code && uno.code !== dos.code);
  assert.match(await (await persona().ir("/capacitaciones/miembros")).text(), /href="\/examen"/, "el material tiene que mostrar su examen");

  const ana = persona(), entrar = (p, nombre, codigo) => p.llamar("/examen", "/examen", "entrar", nombre, codigo).then(resultado);
  assert.match((await entrar(ana, "Ana", "ZZZZZZ")).error, /no existe/);
  assert.match((await entrar(ana, " ", uno.code)).error, /nombre/);
  assert.equal((await entrar(ana, "Ana", uno.code.toLowerCase())).error, undefined);
  const mandar = (p, respuestas, entregar) => p.ir("/examen/turno", { method: "POST", body: JSON.stringify({ respuestas, entregar }) });
  const previa = await (await ana.ir("/examen")).text();
  assert.match(previa, /Empezar/); assert.doesNotMatch(previa, /Consigna/, "las preguntas no se ven antes de empezar");
  assert.equal((await mandar(ana, [0, 0, 0], true)).status, 401);
  const empezar = async (p) => p.ir("/examen", { method: "POST", body: formulario(await (await p.ir("/examen")).text(), "Empezar"), headers: { origin: new URL(SITIO).origin } });
  await empezar(ana);
  const t = await db.examTurn.findUnique({ where: { id: uno.id } });
  assert.equal(t.questions.length, 3);
  const rindiendo = await (await ana.ir("/examen")).text();
  assert.match(rindiendo, /Consigna/); assert.doesNotMatch(rindiendo, /correcta/, "no puede viajar cuál es la correcta");
  assert.equal((await mandar(ana, [9, 0, 0])).status, 400);
  const bien = t.questions.map((q) => q.correcta), mal = bien.map((c) => 1 - c);
  assert.deepEqual(await (await mandar(ana, [bien[0], -1, -1])).json(), { terminado: false });
  assert.deepEqual(await (await mandar(ana, [bien[0], bien[1], mal[2]], true)).json(), { terminado: true });
  // Ya entregado: no cambia más, ni volviendo a entrar con el código y otro nombre
  await mandar(ana, bien, true);
  assert.equal((await entrar(persona(), "Otra", uno.code)).error, undefined);
  const final = await db.examTurn.findUnique({ where: { id: uno.id } });
  assert.deepEqual([final.answers, final.name], [[bien[0], bien[1], mal[2]], "Ana"]);
  assert.match((await (await ana.ir("/examen")).text()).replaceAll("<!-- -->", ""), /2 de 3/);

  // Pasado el tiempo vale lo último guardado
  const beto = persona();
  await entrar(beto, "Beto", dos.code); await empezar(beto);
  await db.examTurn.update({ where: { id: dos.id }, data: { deadline: new Date(Date.now() - 20_000) } });
  assert.deepEqual(await (await mandar(beto, [0, 0, 0], true)).json(), { terminado: true });
  assert.deepEqual((await db.examTurn.findUnique({ where: { id: dos.id } })).answers, [-1, -1, -1]);
  assert.match((await (await jefe.ir(`/admin/examenes/${id}`)).text()).replaceAll("<!-- -->", ""), /Beto[\s\S]*0 de 3/);

  // Gestión ve en qué se equivocó cada uno; los demás, no
  const respuestas = `/admin/examenes/${id}/${uno.id}`, detalle = (await (await jefe.ir(respuestas)).text()).replaceAll("<!-- -->", "");
  assert.match(detalle, /2 de 3/); assert.equal(detalle.match(/\(incorrecta\)<\/span>/g).length, 1);
  assert.match(destino(await ana.ir(respuestas)), /\/admin\/login$/);

  // Eliminado, el código no sirve; recuperado, vuelve con sus notas
  const antes = await db.exam.findUnique({ where: { id }, include: { turns: { orderBy: { id: "asc" } } } });
  const cuerpo = new FormData();
  const html = await (await jefe.ir(`/admin/examenes/${id}`)).text(), form = html.match(/<form[\s\S]*?<\/form>/g).find((f) => f.includes('value="examen"'));
  for (const [x] of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) cuerpo.append(/name="([^"]*)"/.exec(x)[1], (/value="([^"]*)"/.exec(x)?.[1] ?? "").replaceAll("&quot;", '"'));
  const boton = /<button[^>]*name="(\$ACTION[^"]*)"[^>]*>/.exec(form); if (boton) cuerpo.append(boton[1], (/value="([^"]*)"/.exec(boton[0])?.[1] ?? "").replaceAll("&quot;", '"'));
  assert.match(destino(await jefe.ir(`/admin/examenes/${id}`, { method: "POST", body: cuerpo, headers: { origin: new URL(SITIO).origin } })), /\/admin\/examenes\?ok=Eliminado/);
  assert.match((await entrar(persona(), "Ana", uno.code)).error, /no existe/);
  await jefe.enviar("/admin?tab=papelera", "id", {});
  assert.deepEqual(await db.exam.findUnique({ where: { id }, include: { turns: { orderBy: { id: "asc" } } } }), antes);
});
