# SPEC 01 — MVP visual: todas las pantallas de la plantilla en Next.js

> **Estado:** Implementado
> **Depende de:** ninguna
> **Fecha:** 2026-11-27
> **Objetivo:** Portar a Next.js (App Router, rutas reales) las 5 pantallas de `references/templates/` (Biblioteca, Detalle, Reproductor, Acceso, Salón de la Fama) con navegación y datos ficticios, solo en su parte visual y sin ningún juego real.

---

## Por qué existe este spec

La plantilla de `references/templates/` es una SPA con React por CDN, estado + hash y datos mock. El proyecto es Next 16 con `cacheComponents`. Este spec define cómo traducir esa plantilla sin cambiar su aspecto, y deja los datos aislados en `app/data/` para sustituirlos luego por una base de datos sin tocar las pantallas.

`app/globals.css` ya contiene el tema portado de `styles.css` (tokens, `.av-*`, `.card`, `.podium`, `.crt`, etc.) y `app/layout.tsx` ya carga las fuentes con `next/font`. Este spec los reutiliza, no los rehace.

---

## Alcance

**Dentro:**

- Rutas reales: `/` (Biblioteca), `/juegos/[id]` (Detalle), `/jugar/[id]` (Reproductor), `/acceso` (Acceso), `/salon` (Salón de la Fama).
- Navegación global (`Nav` con menú móvil, contador de créditos decorativo) y pie de página, montados en `app/layout.tsx`.
- Biblioteca: hero, búsqueda por nombre, chips de categoría, grilla de tarjetas con efecto tilt, estado vacío "NO HAY RESULTADOS".
- Detalle: portada, etiquetas, descripción, franja de estadísticas, botones "JUGAR AHORA" / "VOLVER AL VAULT" y ranking de 10 filas.
- Reproductor: HUD, marco CRT con arena decorativa, puntuación simulada que sube sola, Pausa/Reanudar, Fin, Salir, modal "FIN DEL JUEGO", guardado de puntuación en `localStorage`.
- Acceso: pestañas Iniciar Sesión / Crear Cuenta, formulario, "Jugar como invitado", botones Google/GitHub sin función.
- Salón de la Fama: pestañas por juego, podio top 3, tabla de 12 filas, fila "tu mejor marca" si hay sesión.
- Sesión simulada: el nombre de usuario se guarda en `localStorage` (clave `av_user`) y cambia el `Nav` y el Salón.
- Datos ficticios en `app/data/`, tipados en TypeScript, con el generador determinista de puntuaciones de la plantilla.
- Adaptación responsive igual que la plantilla (menú hamburguesa).

**Fuera de alcance (para otros specs):**

- Cualquier juego real (lógica, canvas, controles). La arena del Reproductor es decorativa.
- Backend, base de datos, autenticación real (contraseñas, OAuth Google/GitHub, cookies de sesión).
- Mezclar las puntuaciones guardadas en `localStorage` (`av_scores`) con los rankings del Detalle y del Salón: estos muestran solo el mock.
- Registro de partidas, perfiles de jugador, créditos funcionales, "Términos" reales.
- Tests automatizados (no hay test runner configurado).
- Rediseño visual: se respeta el aspecto de la plantilla.

---

## Modelo de datos

Datos ficticios en `app/data/`. Cuando exista base de datos, solo cambia el origen de estas funciones; las pantallas no deberían cambiar.

```ts
// app/data/games.ts
export type GameCategory = "ARCADE" | "PUZZLE" | "SHOOTER" | "VERSUS";
export type GameColor = "cyan" | "magenta" | "yellow" | "green";

export type Game = {
  id: string;            // slug: "bloque-buster", "caida", ...
  title: string;
  short: string;
  long: string;
  cat: GameCategory;
  cover: string;         // clase CSS: "cover-bricks", "cover-tetro", ...
  color: GameColor;
  best: number;
  plays: string;         // "12.4K"
};

export const GAMES: Game[];                 // los 8 juegos de la plantilla
export const CATS: readonly ["TODOS", ...GameCategory[]];
export function getGame(id: string): Game | undefined;

// app/data/scores.ts
export type ScoreRow = { rank: number; name: string; score: number; date: string }; // date "dd/mm/2026"
export function seededScores(seed: number, count?: number): ScoreRow[]; // determinista

// Tipos en cliente (no van en app/data/)
export type SessionUser = { name: string };            // clave localStorage: "av_user"
export type SavedScore = { game: string; score: number; name: string; at: number }; // clave: "av_scores" (array)
```

Convenciones:

- Semillas del ranking, igual que la plantilla: Detalle `id.length * 17 + 3` con 10 filas; Salón `id.length * 23 + 7` con 12 filas.
- Números con `toLocaleString("es-ES")`.
- Nombre de usuario en mayúsculas, máximo 10 caracteres.
- Todo el texto de la interfaz en español.

---

## Plan de implementación

Antes del paso 1: leer en `node_modules/next/dist/docs/` lo relativo a rutas dinámicas (`params` asíncronos), `generateStaticParams`, Client Components y `cacheComponents` (obligatorio por `CLAUDE.md`). Para el diseño de la UI se aplica la skill de frontend del proyecto, con la plantilla como fuente visual.

1. **Datos.** Crear `app/data/games.ts` y `app/data/scores.ts` con los tipos y el contenido de `data.jsx`. Verificación: `npm run build` compila sin errores de tipos.
2. **Sesión simulada.** Crear `app/components/session-provider.tsx` (Client Component) con contexto `{ user, signIn, signOut }` respaldado por `localStorage["av_user"]`, sin errores de hidratación. Verificación: `npm run dev` sigue mostrando la página actual.
3. **Nav y pie.** Crear `app/components/nav.tsx` (cliente: enlace activo con `usePathname`, menú móvil, botón de sesión) y `app/components/footer.tsx`. Montarlos con el `SessionProvider` en `app/layout.tsx` dentro de `.av-root`, con `<main className="av-main">`. Verificación: el Nav aparece en `/` y sus enlaces apuntan a `/` y `/salon`.
4. **Biblioteca.** Reemplazar `app/page.tsx` por la Biblioteca. Crear `app/components/game-card.tsx` (tilt) y `app/components/library.tsx` (cliente: búsqueda + chips + estado vacío). Las tarjetas enlazan a `/juegos/[id]`. Verificación: filtrar por texto y por categoría actualiza la grilla.
5. **Detalle.** Crear `app/juegos/[id]/page.tsx` con `params` asíncrono, `generateStaticParams` sobre `GAMES` y `notFound()` si el id no existe. Incluye el ranking de 10 filas. "JUGAR AHORA" enlaza a `/jugar/[id]`; "VOLVER AL VAULT" a `/`. Verificación: `/juegos/caida` renderiza y `/juegos/xyz` da 404.
6. **Acceso.** Crear `app/acceso/page.tsx` y `app/components/auth-form.tsx` (cliente: pestañas, campos, envío). Entrar llama a `signIn({ name })` y redirige a `/`; "Jugar como invitado" redirige a `/` sin sesión. Verificación: tras entrar, el Nav muestra el nombre del usuario.
7. **Salón de la Fama.** Crear `app/salon/page.tsx` y `app/components/hall-of-fame.tsx` (cliente: pestañas por juego, podio, tabla, fila "tu mejor marca" solo con sesión). Verificación: cambiar de pestaña cambia podio y tabla; con y sin sesión varía la fila final.
8. **Reproductor.** Crear `app/jugar/[id]/page.tsx` (mismos `params` y 404 que el Detalle) y `app/components/game-player.tsx` (cliente: HUD, arena decorativa, puntuación simulada, pausa, modal de fin, guardado en `localStorage["av_scores"]`). "SALIR" vuelve a `/juegos/[id]`; "VOLVER AL VAULT" a `/`. Verificación: Fin → modal → Guardar → aviso "PUNTUACIÓN GUARDADA" y entrada nueva en `av_scores`.
9. **Metadatos y pulido.** Ajustar `metadata` de `app/layout.tsx` (y `generateMetadata` en Detalle y Reproductor con el título del juego). Verificación: `npm run lint` y `npm run build` terminan sin errores ni avisos de deprecación.

---

## Criterios de aceptación

- [ ] `npm run lint` y `npm run build` terminan con código 0.
- [ ] Existen las 5 rutas: `/`, `/juegos/[id]`, `/jugar/[id]`, `/acceso`, `/salon`, y cada una renderiza sin errores en la consola del navegador.
- [ ] `/juegos/xyz` y `/jugar/xyz` devuelven la página 404.
- [ ] La Biblioteca muestra los 8 juegos; escribir "caí" deja solo CAÍDA; el chip SHOOTER deja INVASORES y ROCAS; una búsqueda sin coincidencias muestra "NO HAY RESULTADOS".
- [ ] Hacer clic en una tarjeta o en su botón JUGAR lleva a `/juegos/[id]` de ese juego.
- [ ] El Detalle muestra etiquetas, descripción, 3 estadísticas y exactamente 10 filas de ranking, con las 3 primeras con estilo top1/top2/top3.
- [ ] Recargar el Detalle o el Salón muestra los mismos nombres y puntuaciones (el mock es determinista).
- [ ] En el Reproductor la puntuación sube sola; PAUSA la detiene y muestra "EN PAUSA"; REANUDAR la retoma.
- [ ] Pulsar FIN abre el modal "FIN DEL JUEGO" con la puntuación final; GUARDAR PUNTUACIÓN muestra "PUNTUACIÓN GUARDADA" y añade un elemento a `localStorage["av_scores"]`; JUGAR DE NUEVO reinicia a 0 puntos, 3 vidas, nivel 01.
- [ ] Iniciar sesión con usuario "pedro" guarda `{"name":"PEDRO"}` en `localStorage["av_user"]` y el Nav muestra "PEDRO"; cerrar sesión borra la clave.
- [ ] La pestaña "CREAR CUENTA" muestra el campo de correo; "INICIAR SESIÓN" lo oculta.
- [ ] El Salón muestra podio (02, 01, 03), 12 filas de tabla y, solo con sesión iniciada, la fila "TU MEJOR MARCA EN {JUEGO}".
- [ ] En ancho < 768 px el botón hamburguesa abre el menú lateral y sus enlaces lo cierran al navegar.
- [ ] El enlace activo del Nav es "Biblioteca" en `/`, `/juegos/*` y `/jugar/*`, y "Salón de la Fama" en `/salon`.
- [ ] Ningún archivo de `app/` importa algo desde `references/`.
- [ ] Recargar con sesión guardada no produce errores de hidratación en la consola.

---

## Decisiones

- **Sí:** rutas reales de App Router. URLs compartibles y encaja con Next; la plantilla con hash era un límite de su formato CDN.
- **No:** replicar la SPA con estado + hash en `app/page.tsx`. Va contra App Router y no escala.
- **Sí:** datos ficticios en `app/data/` con tipos TS (decisión del usuario). Aísla la fuente para cambiarla por base de datos después.
- **Sí:** sesión simulada en `localStorage` con contexto de React. Permite ver las variantes con y sin usuario sin backend.
- **No:** autenticación real. Requiere backend y va en otro spec.
- **Sí:** Reproductor completo con puntuación simulada y guardado en `localStorage`. Cubre todas las pantallas visibles de la plantilla.
- **No:** mezclar `av_scores` con los rankings. Añade lógica cliente y riesgo de hidratación; se resuelve cuando haya base de datos. (Decisión asumida por defecto; revisar al aprobar el spec.)
- **Sí:** reutilizar `app/globals.css` existente. Ya porta el tema; duplicarlo no aporta nada.
- **Sí:** Server Components por defecto; `"use client"` solo donde hay estado, `localStorage` o eventos de ratón.
- **Sí:** `generateStaticParams` en las rutas dinámicas. Los 8 ids se conocen y evita problemas de renderizado dinámico con `cacheComponents`.
- **No:** React/Babel por CDN ni las clases de `styles.css` fuera de `globals.css`.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Error de hidratación al leer `localStorage` en el primer render | Leer la sesión en `useSyncExternalStore` o en un efecto; el servidor renderiza siempre el estado "sin sesión". |
| `cacheComponents` rompe rutas dinámicas con `params` | Usar `generateStaticParams` y seguir la documentación de `node_modules/next/dist/docs/` antes de escribir. |
| `Math.random` en el Reproductor causa diferencias servidor/cliente | Usarlo solo dentro de `setInterval` (efecto), nunca durante el render. |
| `localStorage` no disponible (modo privado) | Envolver lecturas y escrituras en `try/catch`; la app funciona sin persistir. |
| La carpeta `app/data/` podría confundirse con una ruta | No contiene `page.tsx` ni `route.ts`, así que Next no la enruta. |

---

## Lo que **no** entra en este spec

- Ningún juego real ni su motor.
- Backend, base de datos, autenticación real u OAuth.
- Rankings que mezclen puntuaciones guardadas por el usuario.
- Perfil de jugador, créditos funcionales, términos y condiciones reales.
- Tests automatizados.
- Cambios al diseño visual de la plantilla.

Cada uno de estos puntos, si se aborda, va en su propio spec.
