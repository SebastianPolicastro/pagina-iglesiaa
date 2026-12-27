# Diseño del sitio

## Cómo verlo en esta computadora
`node .local/iniciar.mjs` y abrir http://localhost:3000. Usa una base de datos propia de esta computadora, con contenido marcado como [Ejemplo].
Los accesos de prueba a Gestión y Líderes están en `.local/accesos-locales.json`. La carpeta `.local` no se sube al repositorio.

**No uses `npm run dev` ni `npm start` para probar:** toman el archivo `.env`, que apunta a una base de Neon. Ingresar o publicar desde ahí escribe en esa base.

## Idea central
La puerta del logotipo está entreabierta y de ella sale luz. En el inicio, esa luz cae al piso e ilumina "Nuestra historia". Vuelve en los ingresos, en Horarios y en las cuatro puertas de Capacitaciones. En la página no encontrada, la puerta está cerrada.

- **Inicio:** bienvenida, historia, lema, y los días de reunión con el próximo encuentro. "Nuestra historia" y el lema van siempre, centrados en todos los tamaños.
- **Horarios:** una puerta que se abre. El miércoles es la hoja y el sábado, la luz de atrás.
- **Capacitaciones:** cuatro puertas iguales. La de Líderes es la única cerrada, con candado. Adentro de cada área no hay puerta: en Miembros y Líderes, el video de introducción va al lado del título y asoma sobre los materiales.
- **Jóvenes:** el color lo pone su propio logotipo; el resto usa la paleta del sitio.
- **Anuncios:** abre con el último publicado.
- **Calendario:** el mes a un costado, o arriba en celular, y primero lo que viene. Lo que pasó queda debajo.
- **Privacidad:** texto corrido, enlazado desde el pie. Describe lo que el sitio hace de verdad.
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
- Video de introducción de Miembros y Líderes, y su portada: `public/videos`.
- Colores, letra y espacios: `app/estilos/tokens.css`.

## Pendiente
- "Nuestra historia" sigue con el texto provisorio.
