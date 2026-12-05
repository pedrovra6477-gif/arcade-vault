# SPEC 04 — Integración base de Supabase en Next.js

> **Estado:** Implementado
> **Depende de:** SPEC 03
> **Fecha:** 2026-12-05
> **Objetivo:** Dejar Supabase integrado en la aplicación (SDK, clientes de navegador y servidor, proxy de sesión y comprobación de conexión) para que los siguientes specs puedan usarlo, sin cambios visibles.

---

## Por qué existe este spec

Hoy la sesión y las puntuaciones viven en `localStorage` y el proyecto Supabase conectado por MCP (`.mcp.json`) no tiene tablas ni migraciones. Autenticación, puntuaciones y catálogo necesitan la misma fontanería. Este spec la construye una sola vez y aislada, para que cada funcionalidad posterior tenga su propio spec y no mezcle configuración con producto.

---

## Alcance

**Dentro:**

- Dependencias `@supabase/supabase-js` y `@supabase/ssr` en `package.json`.
- Cliente de navegador en `lib/supabase/client.ts`, para Client Components.
- Cliente de servidor en `lib/supabase/server.ts`, para Server Components, Server Actions y Route Handlers, con las cookies de `next/headers`.
- Lectura de configuración en un único módulo, `lib/supabase/env.ts`.
- Proxy de sesión: `proxy.ts` en la raíz y su lógica en `lib/supabase/proxy.ts`, que refresca las cookies de sesión de Supabase.
- Variables `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` añadidas a `.env.example` y a `.env.local` como placeholders vacíos, que el desarrollador completa manualmente.
- Comando `npm run supabase:check` (`scripts/check-supabase.mjs`) que comprueba la conexión con el proyecto.
- Sección "Supabase" en `README.md`.

**Fuera de alcance (para otros specs):**

- Autenticación: registro, inicio y cierre de sesión, OAuth, enlace mágico. `/acceso` y `session-provider.tsx` no cambian.
- Rutas protegidas o redirecciones en el proxy.
- Tablas, migraciones, políticas RLS y carpeta `supabase/`.
- Tipos TypeScript generados desde la base de datos.
- Cliente de administración con clave secreta (`service_role` / `sb_secret_…`).
- Guardar puntuaciones o mostrar rankings reales. `av_scores`, `app/data/` y las pantallas no cambian.
- Supabase CLI y stack local con Docker.
- Storage, Realtime y Edge Functions.
- Ruta de health check en la web.
- Tests automatizados (no hay test runner).

---

## Modelo de datos

Este spec no introduce tablas ni estructuras de datos. Introduce configuración y tres funciones.

Variables de entorno:

| Variable                               | Obligatoria | Uso                                                                         |
| -------------------------------------- | ----------- | --------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`             | Sí          | URL de la API del proyecto.                                                 |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí          | Clave publicable (`sb_publishable_…`). Es visible en el cliente por diseño. |

Contratos:

```ts
// lib/supabase/env.ts
export function getSupabaseEnv(): {
  url: string;
  publishableKey: string;
} | null;

// lib/supabase/client.ts
export function createClient(): SupabaseClient;

// lib/supabase/server.ts
export function createClient(): Promise<SupabaseClient>; // usa await cookies()

// lib/supabase/proxy.ts
export function updateSession(request: NextRequest): Promise<NextResponse>;
```

Convenciones:

- Las variables se leen con acceso literal (`process.env.NEXT_PUBLIC_SUPABASE_URL`) para que Next.js las incluya en el bundle del cliente.
- Si falta alguna variable, los dos `createClient` lanzan un error que nombra las variables esperadas.
- Si falta alguna variable, `updateSession` deja pasar la petición sin tocarla y escribe un aviso con `console.warn`. La web sigue funcionando.
- El cliente de servidor se crea en cada petición y nunca se guarda en una variable global.
- En `server.ts`, un fallo al escribir cookies desde un Server Component se ignora, porque el proxy ya las refresca.
- `updateSession` llama a `supabase.auth.getClaims()` y nunca a `getSession()`.
- `updateSession` copia las cookies refrescadas en la petición y en la respuesta, y aplica las cabeceras de caché que entrega `setAll`.
- El `matcher` de `proxy.ts` excluye `_next/static`, `_next/image`, `favicon.ico` y las imágenes (`svg`, `png`, `jpg`, `jpeg`, `gif`, `webp`).

---

## Plan de implementación

Antes del paso 1: leer en `node_modules/next/dist/docs/` lo relativo a Proxy, `cookies()`, variables de entorno y su interacción con `cacheComponents` (obligatorio por `CLAUDE.md`). Consultar la guía vigente "Creating a Supabase client for SSR" con la herramienta `search_docs` del MCP de Supabase.

1. **Dependencias y variables.** Instalar `@supabase/supabase-js` y `@supabase/ssr`. Añadir las dos variables a `.env.example` (sin valores) y ajustar su comentario inicial, que hoy dice que todo se lee solo en el servidor. Añadirlas también a `.env.local` como placeholders vacíos, sin borrar ni modificar lo que ya contiene. Los valores no los rellena la implementación: los completa el desarrollador manualmente desde el panel de Supabase. Verificación: `npm run build` termina sin errores.
2. **Comprobación de conexión.** Crear `scripts/check-supabase.mjs` y el script `"supabase:check": "node --env-file=.env.local scripts/check-supabase.mjs"`. Hace `GET {URL}/auth/v1/settings` con la cabecera `apikey`. Si la respuesta es 200 imprime `OK` y sale con código 0. Si falta una variable, falla la red o la respuesta no es 200, imprime el motivo sin mostrar la clave y sale con código 1. Verificación: con los placeholders vacíos el comando sale con código 1 y nombra las variables que faltan; cuando el desarrollador las completa, imprime `OK`.
3. **Configuración y clientes.** Crear `lib/supabase/env.ts`, `lib/supabase/client.ts` y `lib/supabase/server.ts`. Verificación: `npm run build` compila sin errores de tipos.
4. **Proxy de sesión.** Crear `lib/supabase/proxy.ts` y `proxy.ts` en la raíz. Sin redirecciones. Verificación: con `npm run dev`, todas las rutas existentes cargan igual que antes, con y sin las variables definidas.
5. **Documentación.** Añadir a `README.md` la sección "Supabase": variables, `npm run supabase:check`, cuándo usar cada cliente y la convención de migraciones para specs futuros. Avisar de que, con `cacheComponents`, cualquier componente que use el cliente de servidor debe quedar dentro de `<Suspense>`. Verificación: `npm run lint` y `npm run build` terminan sin errores ni avisos de deprecación.

---

## Criterios de aceptación

- [ ] `npm run lint` y `npm run build` terminan con código 0.
- [ ] `package.json` incluye `@supabase/supabase-js`, `@supabase/ssr` y el script `supabase:check`.
- [ ] Existen `lib/supabase/env.ts`, `lib/supabase/client.ts`, `lib/supabase/server.ts`, `lib/supabase/proxy.ts` y `proxy.ts`.
- [ ] `npm run supabase:check` con variables válidas imprime `OK` y sale con código 0.
- [ ] `npm run supabase:check` con una clave inválida o una variable ausente sale con código 1, explica el motivo y no imprime la clave.
- [ ] `/`, `/biblioteca`, `/juegos/caida`, `/jugar/caida`, `/salon`, `/acceso` y `/acerca` cargan sin errores en la consola del navegador ni del servidor.
- [ ] Sin las variables de Supabase, esas rutas siguen cargando y el servidor registra un aviso.
- [ ] La salida de `npm run build` muestra el Proxy y ningún aviso sobre `middleware`.
- [ ] Iniciar sesión simulada, guardar una puntuación y enviar el formulario de `/acerca` funcionan como antes.
- [ ] `.env.example` lista las dos variables nuevas sin valores y `.env.local` sigue ignorado por git.
- [ ] La implementación deja las dos variables en `.env.local` como placeholders vacíos y conserva las que ya había.
- [ ] Ningún archivo versionado contiene una clave secreta ni la contraseña de la base de datos.
- [ ] El proyecto Supabase sigue sin tablas ni migraciones nuevas.
- [ ] `README.md` tiene la sección "Supabase".

---

## Decisiones

- **Sí:** spec solo de integración (decisión del usuario). Los siguientes specs parten de una base ya probada.
- **No:** incluir autenticación o puntuaciones. Cada una va en su propio spec.
- **Sí:** `@supabase/ssr` con clientes separados de navegador y servidor. Es la vía oficial para App Router y guarda la sesión en cookies.
- **No:** un único cliente de `@supabase/supabase-js`. En el servidor no vería la sesión del usuario.
- **Sí:** `proxy.ts` desde ahora (decisión del usuario). Los Server Components no pueden escribir cookies y el spec de autenticación lo necesitará.
- **No:** `middleware.ts`. Next 16 lo renombró a Proxy.
- **Sí:** clave publicable (`sb_publishable_…`). Es el formato actual de Supabase.
- **No:** clave `anon` heredada (`NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- **Sí:** placeholders vacíos en `.env.local` que completa el desarrollador. La implementación no escribe valores reales en el archivo.
- **Sí:** `.env.example` como plantilla de variables. Ya existe desde SPEC 03 y `.gitignore` lo permite.
- **No:** crear un `.env.template`. Duplicaría `.env.example`.
- **No:** cliente de administración. Nada lo necesita y evita manejar una clave que salta RLS.
- **No:** tipos generados en este spec. La base está vacía; se generan en el primer spec que cree tablas.
- **Sí:** en specs futuros, el esquema se cambia con SQL versionado en `supabase/migrations/` y aplicado al proyecto remoto con el MCP (decisión del usuario). La carpeta se crea con la primera migración.
- **No:** Supabase CLI con Docker, ni cambios de esquema solo desde el panel.
- **Sí:** script de terminal para verificar la conexión (decisión del usuario).
- **No:** ruta `/api/health`. Quedaría pública en producción.
- **Sí:** el proxy deja pasar la petición si falta configuración. Un clon sin `.env.local` sigue pudiendo ver la web, que hoy no depende de Supabase.
- **Sí:** código compartido en `lib/supabase/` en la raíz. Sigue la guía oficial y funciona con el alias `@/*`.

---

## Riesgos

| Riesgo                                                                                  | Mitigación                                                                                                                                                    |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cacheComponents` falla en build si un componente usa `cookies()` fuera de `<Suspense>` | Este spec no consume el cliente de servidor en ninguna pantalla; la regla se documenta en `README.md`.                                                        |
| El proxy se ejecuta en todas las rutas y un fallo de Supabase afecta a toda la web      | Sin redirecciones; un error al refrescar la sesión no bloquea la petición.                                                                                    |
| Una CDN cachea una respuesta con cookies de sesión                                      | Aplicar las cabeceras de caché que entrega `setAll`.                                                                                                          |
| La API de `@supabase/ssr` ha cambiado respecto a lo conocido                            | Consultar la guía vigente antes de escribir código.                                                                                                           |
| Se filtra un secreto al repositorio o al bundle                                         | Solo URL y clave publicable llevan `NEXT_PUBLIC_`; `.env.local` sigue ignorado. `SUPABASE_DB_PASSWORD`, ya presente en `.env.local`, no la lee la aplicación. |

---

## Lo que **no** entra en este spec

- Autenticación y rutas protegidas.
- Tablas, migraciones, RLS y tipos generados.
- Puntuaciones y rankings reales.
- Cliente de administración.
- Supabase CLI local, Storage, Realtime y Edge Functions.
- Cambios visuales y tests automatizados.

Cada uno de estos puntos, si se aborda, va en su propio spec.
