# Rediseño del sitio (copia local, sin publicar)

## Cómo verlo
`node .local/iniciar.mjs` y abrir http://localhost:3000. Usa una base de datos propia de esta computadora, con contenido marcado como [Ejemplo].
Los accesos de prueba a Gestión y Líderes están en `.local/accesos-locales.json`.

**No uses `npm run dev` ni `npm start` para probar:** toman el archivo `.env`, que apunta a la base de Neon. Ingresar o publicar desde ahí escribe en esa base.

## Decisiones de diseño
- **Idea central:** la puerta del logotipo está entreabierta, y de ella sale luz. En el inicio esa luz cae al piso y ilumina "Nuestra historia". Vuelve en los accesos y en las cuatro puertas de Capacitaciones. En la página no encontrada, la puerta está cerrada.
- **Cada página tiene su propia composición:** Horarios es una puerta que se abre: el miércoles es la hoja y el sábado la luz de atrás, con el resto de los horarios debajo; Capacitaciones, la cabecera negra y, debajo, cuatro puertas iguales sobre un piso de luz con los nombres (la de Líderes es la única cerrada, con candado); Jóvenes, dos bloques con la hora en rojo y verde; Anuncios abre con el último publicado; en Calendario los días con encuentro se ven encendidos y la lista marca el próximo.
- **Pie:** la dirección en grande con "Cómo llegar". En Gestión y en los accesos queda solo la línea de enlaces.
- **Gestión:** sesiones y actividad pasaron a la pestaña Registro, con emails y títulos en lugar de códigos internos.
- El logotipo de la barra no se tocó. La puerta grande es el mismo dibujo rehecho en vector, con la abertura en amarillo.
- Listas, tablas y bloques con jerarquía en lugar de tarjetas repetidas. Jóvenes conserva los colores de su propio logo.
- El inicio tiene tres momentos: bienvenida, historia y mensaje para quien viene por primera vez. El cierre muestra las dos reuniones generales; el resto de los horarios está a un enlace.

## Tipografías (2)
- **Archivo**, en sus anchos más angostos: títulos, fechas y horas. Acompaña la letra angosta del logotipo.
- **Libre Franklin**: textos, menú, botones y formularios.
Se sirven desde el propio sitio, sin pedidos a Google desde el navegador.

## Paleta
| Uso | Color |
|---|---|
| Principal | Negro `#000000` y blanco `#FFFFFF` |
| Acento, la luz | `#F4B72F`, y suave `#FDF0CD` |
| Texto | `#161616`, secundario `#595959` |
| Neutros | `#F4F4F2`, líneas `#DCDCDA` |
| Errores y eliminar | `#B3261E` |
| Solo Jóvenes | `#E30613` y `#B6EE16` |

## Páginas y componentes modificados
- **Páginas:** inicio, horarios, capacitaciones, las cuatro áreas, jóvenes, anuncios, calendario, acceso de líderes, ingreso a Gestión, panel, edición y página no encontrada.
- **Nuevos:** pantalla de error, estados de carga en anuncios y calendario, ícono de pestaña.
- **Compartidos:** barra y menú móvil, pie, cabecera, botones, campos, avisos, estados vacíos, ventana de confirmación, juego de íconos (`app/ui`).
- **Estilos:** `app/estilos`, con las variables de diseño en `tokens.css`.
- **Correcciones de texto:** tildes faltantes, un texto con caracteres rotos en el panel y horas en formato de 24 h.
- **Dependencias:** solo `@types/react-dom`, de desarrollo. No llega al sitio.
- Sin cambios en base de datos, permisos, acciones del servidor, carga de archivos ni rutas.

## Verificado en la copia local
- TypeScript, build de producción y las 7 pruebas del proyecto: sin errores. El proyecto no tiene lint configurado.
- 38 comprobaciones de uso en navegador: menú móvil, meses del calendario, ingreso correcto e incorrecto, permisos, salida, crear, editar, buscar, filtrar, paginar y eliminar uno o varios.
- Páginas en anchos de 320 a 1920 px: sin desplazamiento horizontal.
- Celular y tablet: 20 pantallas en 5 anchos (320 a 768 px), sin textos cortados ni botones disparejos.
- Revisión automática de accesibilidad (axe, WCAG 2.2 AA) en 15 pantallas, en escritorio y celular: 0 problemas. No reemplaza una prueba con lector de pantalla.

## Pendiente
- **Nuestra historia** sigue con el texto provisorio. Se cambia en `lib/sitio.ts`.
- **PDF:** subir, abrir y eliminar material no se pudo probar de punta a punta, porque la copia local no se conecta al almacenamiento real. Localmente esas acciones muestran error.
- No hay fotografías de la iglesia en el proyecto. No se agregaron imágenes de stock.

## Revisión con guías de diseño, accesibilidad y rendimiento

- **Calendario:** primero lo que viene; lo que ya pasó queda debajo, en "Ya pasaron".
- **Jóvenes:** el día va antes de la aclaración sobre la fecha.
- **Ingresos:** si la clave es incorrecta, el campo queda marcado, enfocado y vinculado al mensaje de error.
- **Gestión:** el código para subir PDF se descarga recién al subir (de 192 KB a 147 KB de JavaScript al entrar).
- **Carga:** la letra provisoria de los títulos ocupa casi lo mismo que la definitiva, y las pantallas de espera reservan el lugar. El movimiento al cargar (CLS) en celular bajó de 0,100 a 0 en Calendario y de 0,077 a 0,023 en Horarios.
- **Lectura:** ninguna palabra de los títulos se parte entre 320 y 1920 px, y nada se desborda al aumentar el espacio entre letras.

## Próximo encuentro en el inicio

Después de la historia, el inicio muestra el próximo encuentro cargado en el calendario (`app/ui/Proximo.tsx`) y enlaza a su mes. Se actualiza solo. Si no hay encuentros por venir, o la base no responde, el bloque no aparece y el resto de la página se ve igual.
