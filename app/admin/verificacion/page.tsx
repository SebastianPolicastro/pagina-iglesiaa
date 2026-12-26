import { redirect } from "next/navigation";
import { renderSVG } from "uqr";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { olvidarIntentos, puedeIntentar } from "@/lib/login-guard";
import { activar, codigoCorrecto, desactivar, descifrar, empezar, limpio } from "@/lib/verificacion";
import BotonEnviar from "@/app/ui/BotonEnviar";
import Icono from "@/app/ui/Icono";
import { Aviso, ESPERA } from "@/app/ui/Mensajes";
import CampoCodigo from "./CampoCodigo";

export const metadata = { title: "Verificación en dos pasos", robots: { index: false } };
const AQUI = "/admin/verificacion";

async function preparar() { "use server"; await empezar(await requireAdmin()); redirect(AQUI); }
async function confirmar(f: FormData) {
  "use server";
  const id = await requireAdmin();
  if (!(await puedeIntentar("admin", `codigo:${id}`))) redirect(`${AQUI}?error=espera`);
  const quitar = f.get("accion") === "quitar", codigo = limpio(f.get("codigo"));
  if (!(quitar ? await codigoCorrecto(id, codigo) : await activar(id, codigo))) redirect(`${AQUI}?error=1`);
  if (quitar) await desactivar(id);
  await Promise.all([olvidarIntentos("admin", `codigo:${id}`), db.auditLog.create({ data: { actorId: id, action: quitar ? "disable" : "enable", entity: "verificacion", entityId: id } })]);
  redirect(`${AQUI}?ok=1`);
}

export default async function Verificacion({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const id = await requireAdmin(), { error, ok } = await searchParams;
  const cuenta = await db.admin.findUniqueOrThrow({ where: { id } });
  const secreto = !cuenta.totp && cuenta.totpPendiente ? descifrar(cuenta.totpPendiente) : null;
  const enlace = secreto && `otpauth://totp/${encodeURIComponent(`Una Puerta a la Esperanza:${cuenta.email}`)}?secret=${secreto}&issuer=${encodeURIComponent("Una Puerta a la Esperanza")}`;
  return <section className="panel"><div className="in panel-editar">
    <a className="volver" href="/admin?tab=registro"><Icono nombre="anterior" />Volver a Gestión</a>
    <h1>Verificación en dos pasos</h1>
    {error && <Aviso id="codigo-error" tono="error">{error === "espera" ? ESPERA : "El código no es correcto o ya se usó. Esperá a que cambie y probá con el nuevo."}</Aviso>}
    {ok && <Aviso tono="listo">{cuenta.totp ? "Quedó activada." : "Quedó desactivada."}</Aviso>}
    {cuenta.totp ? <form className="formulario panel-form" action={confirmar}><input type="hidden" name="accion" value="quitar" />
        <h2>Está activada</h2><p>Al ingresar se pide la contraseña y un código de tu teléfono. Para desactivarla, escribí un código.</p>
        <CampoCodigo error={!!error} /><BotonEnviar className="btn peligro" enviando="Desactivando…">Desactivar</BotonEnviar></form>
      : enlace ? <form className="formulario panel-form" action={confirmar}><h2>Conectá tu teléfono</h2>
        <ol className="pasos"><li>Instalá una app de códigos, como Google Authenticator.</li>
          <li>Escaneá este dibujo desde la app. Si estás en el mismo teléfono, <a href={enlace}>abrí la app desde acá</a>.
            <div className="qr" role="img" aria-label="Código QR para la app de códigos" dangerouslySetInnerHTML={{ __html: renderSVG(enlace) }} />
            <small>También podés escribir la clave a mano: <code>{secreto!.match(/.{4}/g)!.join(" ")}</code></small></li>
          <li>Escribí el código de seis números que muestra la app.</li></ol>
        <CampoCodigo error={!!error} /><BotonEnviar enviando="Activando…">Activar</BotonEnviar></form>
      : <form className="formulario panel-form" action={preparar}><input type="hidden" name="accion" value="empezar" /><h2>Está desactivada</h2>
        <p>Con esto, quien consiga tu contraseña no puede entrar sin tu teléfono. Si algún día lo perdés, el acceso se recupera creando de nuevo la contraseña desde la computadora donde está el código del sitio.</p>
        <BotonEnviar enviando="Preparando…">Empezar</BotonEnviar></form>}
  </div></section>;
}
