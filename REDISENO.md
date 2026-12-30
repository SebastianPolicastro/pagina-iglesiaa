# Diseño del sitio

## Cómo verlo en esta computadora
`node .local/iniciar.mjs` y abrir http://localhost:3000. Usa una base de datos propia de esta computadora, con contenido marcado como [Ejemplo].
Los accesos de prueba a Gestión y Líderes están en `.local/accesos-locales.json`. La carpeta `.local` no se sube al repositorio.

**No uses `npm run dev` ni `npm start` para probar:** toman el archivo `.env`, que apunta a una base de Neon. Ingresar o publicar desde ahí escribe en esa base.

## Idea central
La puerta del logotipo está entreabierta y de ella sale luz. En el inicio, esa luz cae al piso e ilumina "Nuestra esperanza". Vuelve en los ingresos, en Horarios y en las cuatro puertas de Capacitaciones. En la página no encontrada, la puerta está cerrada.

**Cristo es el centro.** Lo dicen la cruz de la puerta, los vitrales y los versículos, sin recargar. Después viene la comunidad y, en chico, las personas.
- Los vitrales (`app/ui/Vitral.tsx`) son la decoración de las páginas interiores: dibujos chicos, de línea fina, con el arco, el escalón y los colores del logotipo. Hablan siempre de Cristo: la Santa Cena (la cruz y el pan partido; nunca una hostia, un cáliz ni nada que parezca católico: la iglesia es evangélica) en Horarios, la tumba abierta en Anuncios, el fuego en Encuentristas, la paloma sobre el agua en Bautizantes y la Biblia en el video de introducción. Uno por página como mucho. En Inicio ya está la puerta con su cruz, y Calendario va sin dibujo porque es para consultar rápido.
- No hay fotos: se probaron y no combinaban con el dibujo del sitio. Si alguna vez vuelven, la pastora y los líderes van sirviendo o en tamaño chico, nunca como imagen principal.
- Los versículos (`app/ui/Cita.tsx`) van siempre con su cita y salen de la Reina-Valera 1909. Son una frase chica en negrita, del mismo tamaño en todas las páginas, sin franjas ni adornos, y cierran la página: arriba va siempre lo que la persona vino a buscar.

- **Inicio:** corto a propósito. Bienvenida, en quién creemos, lema, los días de reunión con la próxima reunión especial y, al final, un versículo chico. "Nuestra esperanza" y el lema van siempre, centrados en todos los tamaños.
- **Horarios:** una puerta que se abre. El miércoles es la hoja y el sábado, la luz de atrás.
- **Capacitaciones:** cuatro puertas iguales. La de Líderes es la única cerrada, con candado. Adentro de cada área no hay puerta: en Miembros y Líderes, el video de introducción va al lado del título y asoma sobre los materiales.
- **Jóvenes:** el color lo pone su propio logotipo; el resto usa la paleta del sitio.
- **Anuncios:** abre con el último publicado. Mientras no hay ninguno, abre con su vitral.
- **Calendario:** el mes a un costado, o arriba en celular, y primero lo que viene. Lo que pasó queda debajo.
- **Pie:** la dirección en grande con "Cómo llegar". En Gestión y en los ingresos quedan solo los enlaces.
- **Gestión:** la misma identidad, más compacta.

El logotipo no se recolorea ni se invierte: va en blanco sobre negro.

## Letra (2 familias, máximo 3)
- **Bricolage Grotesque:** títulos, fechas y horas.
- **Figtree:** textos, menú, botones y formularios.

Se sirven desde el propio sitio. Los tamaños salen de siete escalones definidos en `app/estilos/tokens.css`: ninguna página usa medidas fuera de esa escala sin motivo.

## Colores
Todos están en `app/estilos/tokens.css`, con su uso al lado. Los principales:

| Uso | Color |
|---|---|
| Principal: barra, pie y puerta | Negro `#000000` |
| Fondo | Marfil `#FBF7EF`, y alternativo `#F5EEE2` |
| La luz de la puerta | `#F1DCBE` |
| Acento: acción principal, dónde estoy, lo próximo | Terracota `#A84A29` |
| Texto | `#161514`, secundario `#5D5850` |
| Errores y eliminar | `#A5142F` |

## Dónde se cambia cada cosa
- Textos de la iglesia, lema, dirección y redes: `lib/sitio.ts`.
- Días y horarios de reunión: `lib/horarios.ts`.
- Anuncios, encuentros y materiales: desde Gestión.
- Video de introducción de Miembros y Líderes: `public/videos`. Su portada: `public/videos/portada-biblia.webp`.
- Colores, letra y espacios: `app/estilos/tokens.css`.

## Pendiente
- La historia de la iglesia: si aparece, vuelve como sección propia.
