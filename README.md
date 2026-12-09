# Una Puerta a la Esperanza

## Arquitectura
Next.js (front y back en un solo proyecto), Prisma + PostgreSQL (Neon), Vercel Blob (PDFs).
`app/` páginas · `app/admin/` panel · `lib/` base y sesión · `prisma/` esquema · `public/` logos

## Publicar (paso a paso)
1. Instalá Node.js LTS. Creá cuentas en GitHub y Vercel.
2. Subí esta carpeta a un repositorio privado de GitHub.
3. En Vercel: Add New > Project > elegí el repositorio.
4. En Storage agregá Neon (base de datos) y Blob con acceso **privado**, conectados al proyecto.
5. En Settings > Environment Variables agregá AUTH_SECRET (32+ caracteres al azar) y LIDERES_CLAVE (la clave que usarán los líderes).
6. En tu compu copiá `.env.example` a `.env`, completalo con los mismos valores y ejecutá:

       npm install
       npx prisma db push
       node --env-file=.env prisma/crear-admin.mjs tu@email.com "UnaClaveLarga123"
   Repetí el último comando para la pastora.
7. En Vercel: Redeploy. El panel está en `/admin`.

Para probar en tu compu: `npm run dev` y abrí http://localhost:3000

## Material y exámenes
En `/admin`: título, Miembros o Líderes, PDF y "Subir material". Después pegá el link del Google Form en ese material y tocá "Guardar link".
En Google Forms: Configuración > "Convertir en cuestionario", marcá las respuestas correctas y agregá "Nombre completo" como pregunta obligatoria. Los resultados se ven en Google.

## Dominio propio
1. Elegí un nombre y registralo en nic.ar (.com.ar o .org.ar; revisá requisitos y arancel vigente). Se ingresa con Clave Fiscal y se renueva cada año.
2. En Vercel: proyecto > Settings > Domains > agregá el dominio.
3. Cargá en el DNS los registros que Vercel te muestre. NIC.ar solo delega, así que podés delegar a los nameservers que indique Vercel.

## Cambiar textos y teléfono
Editá `lib/sitio.ts` desde GitHub (ícono del lápiz) y guardá. Vercel publica solo.
