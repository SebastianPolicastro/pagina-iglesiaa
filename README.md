# Una Puerta a la Esperanza

## Stack

Next.js 16, React 19, Prisma 6, PostgreSQL (Neon) y Vercel Blob para PDFs.

## Configuración local

1. Usá Node.js 24 o 26 (Vercel usa la 26) y copiá `.env.example` a `.env`.
2. Completá `DATABASE_URL`, `AUTH_SECRET`, `LIDERES_CLAVE` y `BLOB_READ_WRITE_TOKEN` si vas a usar archivos.
3. Generá un valor aleatorio nuevo por entorno para `AUTH_SECRET` con `openssl rand -base64 48`.
4. Aplicá las migraciones con `npm run prisma:deploy`.
5. Creá una cuenta administrativa con `node --env-file=.env prisma/crear-admin.mjs admin@email.com "UnaClaveLarga123"`.
6. Ejecutá `npm run dev` y abrí http://localhost:3000.

`LIDERES_CLAVE` conserva el acceso compartido de líderes. Usá un valor largo y único, distinto de `AUTH_SECRET` y de las contraseñas administrativas. No lo compartas en Git ni en chats.

## Variables de entorno

- `DATABASE_URL`: conexión PostgreSQL requerida por Prisma.
- `AUTH_SECRET`: secreto aleatorio de al menos 32 caracteres para firmar sesiones. Usá valores distintos en desarrollo, preview y producción.
- `LIDERES_CLAVE`: clave compartida que habilita `/lideres`.
- `BLOB_READ_WRITE_TOKEN`: token de Vercel Blob requerido para subir, leer y borrar PDFs.

`.env` está excluido por `.gitignore`. `.env.example` contiene marcadores, nunca secretos reales. Si una credencial real se publica, revocala y rotala en el proveedor.

## Migraciones

En una base nueva ejecutá `npm run prisma:deploy`.

Para una base existente inicializada previamente con `prisma db push`, registrá el esquema anterior como baseline y luego aplicá la migración nueva:

    npx prisma migrate resolve --applied 20261209000000_init
    npm run prisma:deploy

Verificá que `DATABASE_URL` apunte al entorno correcto antes de ejecutar cambios. Después de iniciar el historial de migraciones, no uses `prisma db push` en producción.

## Operación

- Configurá Neon y Vercel Blob en cada entorno de Vercel. Los blobs deben tener acceso privado.
- Creá o restablecé administradores con `prisma/crear-admin.mjs`; al cambiar una contraseña se revocan sus sesiones.
- El panel administrativo está en `/admin`; el acceso compartido de líderes está en `/lideres`.
- Lo que se elimina queda 30 días en la Papelera de Gestión y después se borra del todo, con su PDF.
- Las cuentas de los buffets cerrados se ven en Gestión, en Buffet. Los pedidos se borran a los dos meses, cuando alguien ingresa a Gestión o a Líderes o abre el buffet. La lista de comidas se conserva. "Eliminar todos" los borra antes, sin vuelta atrás, y deja solo la última lista de comidas.
- Los exámenes se crean en Gestión, en Exámenes. Cada código sirve para una persona y un solo intento; se rinde en `/examen`. La nota se calcula con las respuestas guardadas y cambiar el examen no toca las notas anteriores.
- Un evento puede repetirse: se carga uno por fecha, unidos por `serie`. Se cambian de a uno y se pueden eliminar o recuperar todos juntos.
- Al crear un examen se pueden pegar todas las preguntas juntas. Cómo se separan está en `lib/pegar.mjs`, con sus casos en `test/pegar.test.mjs`.
- Cada cuenta puede activar la verificación en dos pasos en `/admin/verificacion`. Si se pierde el teléfono, `prisma/crear-admin.mjs` la apaga al cambiar la contraseña. Cambiar `AUTH_SECRET` obliga a hacer lo mismo con cada cuenta que la tenga activada.
- Las visitas se cuentan con Vercel Web Analytics, sin cookies.
- El panel limita listados a diez elementos, muestra actividad reciente y permite revocar sesiones activas.
- Para publicar material, subí PDFs de hasta 25 MB desde el panel. El examen se crea en Exámenes, eligiendo de qué material es. Los enlaces de Google Forms cargados antes siguen andando y se quitan al editar el material.

## Copias de seguridad

- Cada noche, a las 4, Vercel llama a `app/api/copia` (ver `schedules` en `vercel.json`) y se guarda en Vercel Blob, en privado, todo lo que hay en la base. Quedan las últimas 30, una por día. Si una noche falla, se hace al ingresar a Gestión.
- La última se baja desde Gestión, en Registro: un `.zip` con los datos, los PDF y una hoja que explica qué es cada cosa. Conviene guardar una de vez en cuando fuera de Vercel, porque los PDF están solo ahí.
- No llevan contraseñas, sesiones ni intentos de ingreso. Sí llevan nombres de personas y notas: van en un lugar privado. Un pedido del buffet ya borrado puede seguir hasta 30 días más en las copias.
- Para recuperar todo: creá una base vacía, apuntá `DATABASE_URL` a ella, ejecutá `npm run prisma:deploy`, después `node --env-file=.env prisma/restaurar.mjs copia.zip` y por último `prisma/crear-admin.mjs` con el mismo email, para ponerle una contraseña. Si la base ya tiene datos, el programa se niega y no cambia nada.

## Dominio y contenido

Editá los textos institucionales y datos de contacto en `lib/sitio.ts`. El dominio y los registros DNS se configuran en Vercel y el proveedor del dominio.

## Pruebas

- Antes de publicar, Vercel corre `npm run lint` y `npm test` (ver `buildCommand` en `vercel.json`). Si algo falla, sigue en línea la versión anterior.
- `npm run typecheck`, `npm run lint` y `npm test` no necesitan base de datos.
- `npm run test:e2e` recorre los permisos y la publicación de un PDF con el sitio en marcha, iniciado con `NODE_OPTIONS="--require ./test/e2e/almacen.cjs"` para que los archivos no salgan de la computadora. Escribe datos, así que se niega a correr si el sitio o la base no son locales. Las variables que usa están al principio de `test/e2e/permisos.test.mjs`.
