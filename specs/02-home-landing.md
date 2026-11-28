# SPEC 02 — Página de Inicio (landing) y Biblioteca en `/biblioteca`

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-11-28
> **Objetivo:** Portar a Next.js la pantalla Inicio de `references/templates/home-about/home.jsx` como página principal `/`, mover la Biblioteca a `/biblioteca` y añadir "Inicio" al Nav, dejando fuera la pantalla "Acerca de".

---

## Por qué existe este spec

La plantilla `home-about` añade dos pantallas nuevas: Inicio y Acerca de. Este spec cubre solo Inicio. El usuario excluyó expresamente `about.jsx` (Acerca de y Contacto), que irá en otro spec.

En SPEC 01 la Biblioteca ocupa `/`. En la plantilla, Inicio y Biblioteca son pantallas distintas, así que la Biblioteca pasa a `/biblioteca` y todos los enlaces que apuntaban a `/` se actualizan. Es el único cambio sobre código ya implementado.

`app/globals.css` aún no tiene los estilos del Inicio. Se portan desde `references/templates/home-about/styles.css`, **solo** los del Inicio (hero, siluetas, secciones, tarjetas, stats, actividad, precios, CTA final y `.reveal`), sin los de Acerca de ni Contacto.

---

## Alcance

**Dentro:**

- Ruta `/` con la página de Inicio, compuesta por 7 secciones de `home.jsx`:
  1. Hero: eyebrow "INSERTA UNA MONEDA", título de 3 líneas, subtítulo, botones "EXPLORAR JUEGOS" y "CREAR CUENTA", indicador "DESLIZA" y 8 siluetas pixel flotantes decorativas.
  2. "¿POR QUÉ ARCADE VAULT?": 4 tarjetas de características con icono SVG pixel.
  3. "JUEGOS DISPONIBLES AHORA": carrusel de 6 mini-tarjetas y botón "VER TODOS LOS JUEGOS →".
  4. Stats: 3 bloques ("12+ JUEGOS", "MILES DE PARTIDAS", "GLOBAL RANKING").
  5. "ACTIVIDAD EN VIVO": lista de 7 últimas puntuaciones y top 5 de hoy con enlace "VER SALÓN →".
  6. "PRECIOS": tarjeta "JUGADOR VAULT" ($0) y 3 preguntas frecuentes.
  7. CTA final: "¿LISTO PARA JUGAR?" y botón "INSERTAR MONEDA →".
- Animación de aparición al hacer scroll (`.reveal` + `IntersectionObserver`) en las secciones 2 a 7.
- Mover la Biblioteca de `/` a `/biblioteca` sin cambiar su contenido.
- Nav (escritorio y menú móvil): añadir el enlace "Inicio" (`/`) antes de "Biblioteca" (`/biblioteca`). El logo apunta a `/`.
- Actualizar los enlaces que apuntaban a la Biblioteca: "VOLVER AL VAULT" en Detalle, Reproductor y Salón, y el pie de página si los tiene, pasan a `/biblioteca`.
- Redirect de Acceso: tras iniciar sesión o entrar como invitado se va a `/` (se mantiene).
- Datos ficticios tipados en `app/data/activity.ts` (últimas puntuaciones y top de hoy).
- Estilos del Inicio añadidos a `app/globals.css`.
- Responsive igual que la plantilla.

**Fuera de alcance (para otros specs):**

- Pantalla Acerca de y formulario de Contacto (`about.jsx`), y por tanto el enlace "Acerca de" del Nav.
- Datos reales de actividad en vivo, backend o base de datos; los "hace X min" son texto fijo.
- Que "CREAR CUENTA" abra la pestaña de registro por defecto en `/acceso` (apunta a `/acceso` sin parámetros).
- Contadores de stats calculados a partir de `GAMES` (el "12+" se mantiene como texto de la plantilla).
- Cambios de diseño sobre la plantilla.
- Tests automatizados (no hay test runner).

---

## Modelo de datos

Datos ficticios nuevos en `app/data/activity.ts`, sustituibles luego por base de datos sin tocar la pantalla.

```ts
// app/data/activity.ts
import type { GameColor } from "./games";

export type RecentScore = {
  player: string;   // "NEONFOX"
  game: string;     // nombre visible: "Caída", "Bloque Buster"
  score: number;    // se muestra con toLocaleString("es-ES") y prefijo "+"
  ago: string;      // "hace 2 min"
  color: GameColor; // color neón del nombre del jugador
};

export type TopPlayer = { rank: number; player: string; score: number };

export const RECENT_SCORES: RecentScore[]; // 7 filas, valores de home.jsx
export const TOP_TODAY: TopPlayer[];       // 5 filas, valores de home.jsx
```

Convenciones:

- Las mini-tarjetas usan `GAMES.slice(0, 6)` de `app/data/games.ts` (SPEC 01), sin duplicar datos.
- Textos de características, stats, precios y FAQ viven como constantes dentro del componente de la sección; no son datos de dominio.
- La barra de cada fila del top mide `100 - índice * 16` por ciento, igual que la plantilla.
- Todo el texto de la interfaz en español.

---

## Plan de implementación

Antes del paso 1: leer en `node_modules/next/dist/docs/` lo relativo a Client Components y `cacheComponents` (obligatorio por `CLAUDE.md`). Para la UI se aplica la skill de frontend del proyecto, con la plantilla como fuente visual. No leer ni importar `about.jsx`.

1. **Mover la Biblioteca.** Crear `app/biblioteca/page.tsx` con el contenido actual de `app/page.tsx`, y cambiar los enlaces a `/` que significan "ir a la Biblioteca" (`VOLVER AL VAULT` en `app/juegos/[id]/page.tsx`, `app/components/game-player.tsx` y `app/components/hall-of-fame.tsx`) por `/biblioteca`. Verificación: `/biblioteca` muestra la Biblioteca y esos botones llevan allí.
2. **Nav.** En `app/components/nav.tsx` añadir "Inicio" (`/`, activo solo en `/`) en escritorio y menú móvil; "Biblioteca" pasa a `/biblioteca` y se activa en `/biblioteca`, `/juegos/*` y `/jugar/*`. Verificación: el enlace activo cambia correctamente en cada ruta.
3. **Datos.** Crear `app/data/activity.ts` con los tipos y valores de `home.jsx`. Verificación: `npm run build` compila sin errores de tipos.
4. **Estilos.** Portar a `app/globals.css` las reglas del Inicio de `styles.css` (incluida `.reveal` / `.reveal.in` y su soporte de `prefers-reduced-motion`). Verificación: `npm run build` pasa y las páginas existentes no cambian de aspecto.
5. **Hook de scroll.** Crear `app/components/reveal.tsx` (Client Component) que envuelva una sección, añada `.reveal` y la clase `in` con `IntersectionObserver` al entrar en pantalla. Verificación: usado en una sección de prueba, la clase `in` aparece al hacer scroll.
6. **Hero.** Crear `app/components/home/hero.tsx` y `app/components/home/floating-silhouettes.tsx` (Server Components). Reemplazar `app/page.tsx` por el Inicio con solo el Hero. Los botones son `Link` a `/biblioteca` y `/acceso`. Verificación: `/` muestra el hero y los botones navegan.
7. **Características y juegos.** Crear `app/components/home/features.tsx` (con los 4 iconos SVG) y `app/components/home/games-preview.tsx` (mini-tarjetas como `Link` a `/juegos/[id]`; botón a `/biblioteca`), envueltas en `Reveal`. Verificación: se ven 4 tarjetas y 6 mini-tarjetas.
8. **Stats y actividad.** Crear `app/components/home/stats.tsx` y `app/components/home/activity.tsx` leyendo `app/data/activity.ts`; "VER SALÓN →" enlaza a `/salon`. Verificación: 7 filas de ticker y 5 filas de top, las 3 primeras con estilo top1/top2/top3.
9. **Precios y CTA final.** Crear `app/components/home/pricing.tsx` y `app/components/home/final-cta.tsx`; "EMPEZAR GRATIS →" a `/acceso`, "INSERTAR MONEDA →" a `/biblioteca`. Verificación: las 7 secciones están completas en `/`.
10. **Metadatos y pulido.** Ajustar `metadata` de `app/page.tsx` y de `app/biblioteca/page.tsx` (título de la Biblioteca). Verificación: `npm run lint` y `npm run build` terminan sin errores ni avisos de deprecación.

---

## Criterios de aceptación

- [ ] `npm run lint` y `npm run build` terminan con código 0.
- [ ] `/` muestra Inicio con sus 7 secciones y `/biblioteca` muestra la Biblioteca de SPEC 01; ninguna da errores en la consola del navegador.
- [ ] `/biblioteca` conserva búsqueda, chips de categoría, 8 tarjetas y estado vacío "NO HAY RESULTADOS".
- [ ] El Nav muestra "Inicio", "Biblioteca" y "Salón de la Fama", y no muestra "Acerca de".
- [ ] "Inicio" está activo solo en `/`; "Biblioteca" lo está en `/biblioteca`, `/juegos/*` y `/jugar/*`; "Salón de la Fama" en `/salon`.
- [ ] El logo del Nav lleva a `/`.
- [ ] Los botones "VOLVER AL VAULT" de Detalle, Reproductor y Salón llevan a `/biblioteca`.
- [ ] En el Hero, "EXPLORAR JUEGOS" lleva a `/biblioteca` y "CREAR CUENTA" a `/acceso`.
- [ ] La sección "¿POR QUÉ ARCADE VAULT?" muestra exactamente 4 tarjetas con icono.
- [ ] El carrusel muestra exactamente 6 mini-tarjetas, cada una enlaza a `/juegos/[id]` de su juego, y "VER TODOS LOS JUEGOS →" lleva a `/biblioteca`.
- [ ] "ACTIVIDAD EN VIVO" muestra 7 últimas puntuaciones con formato `+184.220` y 5 filas de top con `#01` a `#05`; "VER SALÓN →" lleva a `/salon`.
- [ ] "EMPEZAR GRATIS →" lleva a `/acceso` e "INSERTAR MONEDA →" a `/biblioteca`.
- [ ] Las secciones 2 a 7 aparecen con animación al hacer scroll (clase `in` añadida al entrar en pantalla).
- [ ] Con `prefers-reduced-motion: reduce` las secciones son visibles sin animación.
- [ ] Recargar `/` muestra los mismos datos de actividad (son estáticos).
- [ ] En ancho < 768 px el menú hamburguesa incluye "Inicio" y el Inicio no desborda horizontalmente.
- [ ] Recargar `/` con sesión guardada no produce errores de hidratación.
- [ ] Ningún archivo de `app/` importa algo desde `references/`, y no existe ruta ni componente de Acerca de/Contacto.

---

## Decisiones

- **Sí:** Inicio en `/` y Biblioteca en `/biblioteca`. La landing es la puerta de entrada natural y replica la plantilla; el coste es actualizar unos pocos enlaces.
- **No:** Inicio en `/inicio` con la Biblioteca en `/`. Evita tocar enlaces, pero deja la landing como página secundaria.
- **No:** incluir `about.jsx` ni el enlace "Acerca de" (decisión del usuario). Se evita un 404 hasta que exista su propio spec.
- **Sí:** las 7 secciones del Inicio, fieles a la plantilla. Recortarlas cambiaría el diseño aprobado.
- **Sí:** datos de actividad en `app/data/activity.ts` como mock estático tipado. Mantiene el patrón de SPEC 01 y permite cambiar el origen después.
- **No:** derivar el top de `seededScores`. Cambiaría los nombres respecto a la plantilla sin aportar nada.
- **Sí:** Server Components por defecto; `"use client"` solo en `Reveal`, que necesita `IntersectionObserver`.
- **No:** el `useReveal` global de la plantilla (consulta `document.querySelectorAll`). Un componente `Reveal` por sección encaja mejor con React y evita lógica sobre el DOM global.
- **Sí:** `Link` de Next en lugar de `navigate()` y `onClick`. Da enlaces reales, prefetch y accesibilidad.
- **Sí:** reutilizar `app/globals.css` y añadir solo las reglas del Inicio. No se copian los estilos de Acerca de/Contacto.
- **Sí:** respetar `prefers-reduced-motion` en `.reveal`. Es una mejora de accesibilidad pequeña que la plantilla no incluye.
- **No:** calcular las stats desde `GAMES`. "12+ JUEGOS" es texto de marketing y hoy hay 8 juegos; se conserva el texto de la plantilla.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Quedan enlaces a `/` que debían ir a la Biblioteca | Buscar con `Grep` todos los `href="/"` y `router.push("/")` de `app/` y revisarlos uno a uno; el redirect de Acceso a `/` es intencional. |
| Con `.reveal` las secciones quedan invisibles si JS falla o el observer no dispara | Ocultarlas solo bajo una clase activada por el cliente, o mostrarlas por defecto sin JS; verificar con `prefers-reduced-motion`. |
| Los estilos de Inicio chocan con clases de `globals.css` (`.section-head`, `.kicker`, `.stat-*`) | Comparar nombres antes de portar; si colisionan, prefijar con `home-`. |
| Hay `href` al Nav o al pie que quedaron en `/` tras mover la Biblioteca | Cubierto por el paso 1 y el criterio sobre "VOLVER AL VAULT". |

---

## Lo que **no** entra en este spec

- La pantalla Acerca de, el formulario de Contacto y el enlace "Acerca de".
- Datos reales o actualizados en vivo en "Actividad en vivo".
- Pestaña de registro preseleccionada desde "CREAR CUENTA".
- Stats calculadas desde los datos.
- Cambios de diseño sobre la plantilla.
- Backend, base de datos o autenticación real.
- Tests automatizados.

Cada uno de estos puntos, si se aborda, va en su propio spec.
