# SPEC 03 — Página Acerca de y formulario de Contacto con envío por Resend

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-11-29
> **Objetivo:** Portar a Next.js la pantalla Acerca de de `references/templates/home-about/about.jsx` como ruta `/acerca`, con un formulario de Contacto que envía un correo real al equipo mediante Resend.

---

## Por qué existe este spec

SPEC 02 dejó fuera `about.jsx` (Acerca de y Contacto) y el enlace "Acerca de" del Nav. Este spec cierra ese hueco y añade el primer código de servidor del proyecto: hasta ahora todo era estático o `localStorage`.

La plantilla solo simula el envío (`setSent(...)` sin red). Aquí el envío es real: una Server Action valida los datos y llama a la API de Resend. La interfaz sigue la plantilla exactamente, incluida la terminal de éxito.

`app/globals.css` ya contiene los estilos de Acerca de y Contacto (`.about`, `.highlight`, `.contact-*`, `.terminal-success`, etc., desde la línea ~1072) y `.field` / `.fade-in`. Antes de portar nada se verifica qué falta (p. ej. los `@keyframes` `shake`, `blink`, `pxblink`) y se añade solo eso.

---

## Alcance

**Dentro:**

- Ruta `/acerca` con la pantalla de `about.jsx`, fiel a la plantilla:
  1. Hero "ACERCA DE ARCADE VAULT" con kicker, texto de misión y 3 tarjetas destacadas con icono SVG pixel (HEART, BROWSER, PLANT).
  2. Divisor decorativo de 24 píxeles parpadeantes (`.about-divider`).
  3. Sección Contacto: texto introductorio con 3 consejos (LED) y formulario con NOMBRE, CORREO ELECTRÓNICO y MENSAJE.
  4. Estado de éxito "VAULT-OS // TERMINAL" con el saludo `GRACIAS, {NOMBRE EN MAYÚSCULAS}.` y botón "ENVIAR OTRO MENSAJE".
- Animación `.reveal` al hacer scroll en el divisor y en la sección de Contacto (reutiliza `app/components/reveal.tsx` de SPEC 02).
- Animación `shake` del formulario cuando falta algún campo, igual que la plantilla.
- Envío de correo con Resend desde una Server Action (`app/acerca/actions.ts`):
  - Un solo correo al equipo, con `replyTo` = correo del visitante.
  - Validación en servidor: campos no vacíos, correo con formato válido, longitudes máximas.
  - Campo honeypot oculto: si viene relleno, se responde "éxito" sin enviar nada.
- Estado de error visible en la interfaz si el envío falla, con opción de reintentar sin perder lo escrito.
- Enlace "Acerca de" (`/acerca`) en el Nav, escritorio y menú móvil, después de "Salón de la Fama"; activo solo en `/acerca`.
- Configuración por variables de entorno y `.env.example` documentado.
- Dependencia `resend` añadida a `package.json`.
- Metadatos de la página (`title`, `description`).
- Todo el texto de la interfaz en español.

**Fuera de alcance (para otros specs):**

- Correo de confirmación automático al visitante.
- Dominio propio verificado en Resend (se usa el remitente sandbox por defecto; cambiarlo es solo editar una variable).
- Límite de peticiones (rate limit), CAPTCHA o cualquier medida anti-spam más allá del honeypot.
- Guardar los mensajes en base de datos o mostrarlos en un panel.
- Plantillas de correo con React Email o HTML elaborado (el correo es texto plano).
- Enlace a "Acerca de" en el pie de página.
- Cambios de diseño sobre la plantilla.
- Tests automatizados (no hay test runner).

---

## Modelo de datos

Estructuras nuevas, todas en `app/acerca/`.

```ts
// app/acerca/actions.ts  ("use server")
export type ContactFormState =
  | { status: "idle" }
  | { status: "success"; name: string }                  // name tal cual lo escribió el visitante
  | { status: "invalid"; fields: ContactField[] }        // campos con error de validación
  | { status: "error"; message: string };                // fallo de Resend o de configuración

export type ContactField = "name" | "email" | "message";

export async function sendContact(
  prev: ContactFormState,
  formData: FormData,
): Promise<ContactFormState>;
```

`FormData` esperado: `name`, `email`, `message` y el honeypot `website` (oculto, debe llegar vacío).

Reglas de validación (servidor):

- `name`: obligatorio, máximo 80 caracteres tras `trim()`.
- `email`: obligatorio, máximo 254 caracteres, formato de correo válido.
- `message`: obligatorio, máximo 2000 caracteres tras `trim()`.

Variables de entorno (leídas solo en servidor):

| Variable | Obligatoria | Uso |
| --- | --- | --- |
| `RESEND_API_KEY` | Sí | Clave de la API de Resend. |
| `CONTACT_TO_EMAIL` | Sí | Bandeja del equipo que recibe los mensajes. |
| `CONTACT_FROM_EMAIL` | No | Remitente. Por defecto `Arcade Vault <onboarding@resend.dev>` (sandbox: Resend solo entrega al correo dueño de la cuenta). |

Convenciones:

- Asunto del correo: `[Arcade Vault] Mensaje de {name}`.
- Cuerpo en texto plano con nombre, correo y mensaje.
- Los datos del visitante nunca se escriben en el asunto sin sanear saltos de línea.
- Si falta `RESEND_API_KEY` o `CONTACT_TO_EMAIL`, la acción devuelve `status: "error"` con un mensaje genérico y no filtra qué variable falta al cliente (el detalle va a `console.error` del servidor).

---

## Plan de implementación

Antes del paso 1: leer en `node_modules/next/dist/docs/` lo relativo a Server Actions / Server Functions, `useActionState`, formularios y variables de entorno, y su interacción con `cacheComponents` (obligatorio por `CLAUDE.md`). Para la UI se aplica la skill `frontend-design` del proyecto, con la plantilla como fuente visual. Resend se consulta en su documentación oficial al instalar el SDK.

1. **Nav y página vacía.** Crear `app/acerca/page.tsx` con un título provisional y `metadata`. Añadir "Acerca de" (`/acerca`) en `app/components/nav.tsx`, escritorio y menú móvil, activo solo en `/acerca`. Verificación: el enlace aparece, navega y se marca activo.
2. **Estilos.** Comparar `.about*`, `.highlight*`, `.contact-*`, `.terminal-success`, `.term-*`, `.shake` con `app/globals.css` y portar de `references/templates/home-about/styles.css` solo lo que falte (en especial `@keyframes shake`, `blink`, `pxblink`). Verificación: `npm run build` pasa y las páginas existentes no cambian de aspecto.
3. **Sección Acerca de.** Crear `app/components/about/about-hero.tsx` (Server Component, con los 3 iconos SVG de `HighlightIcon`) y `app/components/about/about-divider.tsx`. Montarlos en `app/acerca/page.tsx`, el divisor envuelto en `Reveal`. Verificación: se ven el hero, 3 tarjetas y el divisor animado.
4. **Formulario sin envío.** Crear `app/components/about/contact-section.tsx` (Client Component) con el texto introductorio, los 3 consejos, los 3 campos y el honeypot oculto. El botón "▶  ENVIAR MENSAJE" valida en cliente campos vacíos y dispara `shake`. Envuelto en `Reveal`. Verificación: enviar vacío sacude el formulario.
5. **Server Action.** Instalar `resend` (`npm install resend`). Crear `app/acerca/actions.ts` con `sendContact`: honeypot, validación, lectura de variables de entorno y llamada a `resend.emails.send`. Crear `.env.example` con las 3 variables, añadir `!.env.example` a `.gitignore` (hoy `.env*` lo ignora) y documentar la configuración en `README.md`. Verificación: `npm run build` compila sin errores de tipos.
6. **Conectar el formulario.** En `contact-section.tsx` usar `useActionState(sendContact, { status: "idle" })`. Estado `success` muestra la terminal VAULT-OS con el nombre; "ENVIAR OTRO MENSAJE" vuelve a `idle` con el formulario vacío. Estado `invalid` marca los campos con error y dispara `shake`. Estado `error` muestra un mensaje en español y conserva lo escrito para reintentar. Mientras se envía, el botón queda deshabilitado con texto "ENVIANDO…". Verificación: con claves reales llega el correo; sin claves aparece el estado de error.
7. **Pulido.** Ajustar `metadata`, comprobar responsive y `prefers-reduced-motion`. Verificación: `npm run lint` y `npm run build` terminan sin errores ni avisos de deprecación.

---

## Criterios de aceptación

- [ ] `npm run lint` y `npm run build` terminan con código 0.
- [ ] `/acerca` carga sin errores en la consola del navegador ni errores de hidratación.
- [ ] El Nav muestra "Inicio", "Biblioteca", "Salón de la Fama" y "Acerca de" (también en el menú móvil); "Acerca de" está activo solo en `/acerca`.
- [ ] El hero muestra el título "ACERCA DE ARCADE VAULT", el texto de misión y exactamente 3 tarjetas destacadas con icono, en colores magenta, cyan y verde.
- [ ] El divisor muestra 24 píxeles parpadeantes y la sección de Contacto aparece con animación al hacer scroll (clase `in`).
- [ ] La sección de Contacto muestra "CONTÁCTANOS", los 3 consejos con LED y los campos NOMBRE, CORREO ELECTRÓNICO y MENSAJE.
- [ ] Enviar con cualquier campo vacío (o solo espacios) no llama al servidor ni envía correo, y el formulario se sacude.
- [ ] Con un correo mal formado, el servidor responde `invalid` y no se envía correo.
- [ ] Con datos válidos y claves correctas, llega un correo a `CONTACT_TO_EMAIL` con asunto `[Arcade Vault] Mensaje de {nombre}`, cuerpo con nombre, correo y mensaje, y `reply-to` igual al correo del visitante.
- [ ] Tras un envío correcto se muestra la terminal "VAULT-OS // TERMINAL" con `MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {NOMBRE EN MAYÚSCULAS}.`
- [ ] "ENVIAR OTRO MENSAJE" devuelve el formulario vacío y editable.
- [ ] Con `RESEND_API_KEY` ausente o inválida se muestra un mensaje de error en español, no se muestra la terminal de éxito y los campos conservan lo escrito.
- [ ] Si el honeypot `website` llega relleno, no se envía ningún correo.
- [ ] Mientras la petición está en curso el botón está deshabilitado y no permite un segundo envío.
- [ ] `RESEND_API_KEY` no aparece en el bundle del cliente ni en ninguna respuesta de red.
- [ ] `.env.example` existe, está versionado y lista las 3 variables; `.env.local` sigue ignorado por git.
- [ ] En ancho < 768 px la página no desborda horizontalmente y el formulario queda en una columna.
- [ ] Con `prefers-reduced-motion: reduce` las secciones son visibles sin animación.
- [ ] Ningún archivo de `app/` importa algo desde `references/`.

---

## Decisiones

- **Sí:** ruta `/acerca`. El resto de rutas del proyecto están en español (`/biblioteca`, `/salon`, `/acceso`, `/jugar`).
- **No:** `/about`. Rompe la convención de rutas en español.
- **Sí:** Server Action con `useActionState`. Es el mecanismo nativo de formularios en App Router, no expone la clave al cliente y evita un Route Handler y un `fetch` manual.
- **No:** Route Handler `/api/contact`. Obliga a serializar JSON y gestionar estados a mano sin aportar nada, ya que nadie más consume el endpoint.
- **Sí:** un solo correo al equipo con `replyTo` del visitante. Basta para responder en 24-48 h y no requiere dominio verificado.
- **No:** correo de confirmación al visitante. En sandbox Resend solo entrega al dueño de la cuenta, y el texto de la plantilla ("TE RESPONDEREMOS PRONTO") ya cubre la expectativa.
- **Sí:** remitente y destinatario por variables de entorno, con `onboarding@resend.dev` por defecto. Permite probar hoy y pasar a dominio propio sin tocar código.
- **Sí:** honeypot más validación de servidor. Frena bots simples sin fricción para el usuario.
- **No:** rate limit en memoria. No es fiable en entornos serverless y añade complejidad; si hace falta, va en otro spec con almacenamiento compartido.
- **Sí:** estado de error visible y conservar lo escrito. La plantilla no contempla fallo de red; perder el mensaje del visitante sería la peor experiencia.
- **Sí:** validación también en cliente para el `shake` inmediato, pero la del servidor es la que manda.
- **Sí:** correo en texto plano. Evita dependencias extra (React Email) para un mensaje interno.
- **Sí:** `Reveal` por sección (patrón de SPEC 02) en lugar del `useReveal` global con `document.querySelectorAll` de la plantilla.
- **Sí:** reutilizar los estilos de Acerca de que ya hay en `globals.css` y portar solo lo que falte.
- **No:** enlace a Acerca de en el pie. Se mantiene el alcance al Nav.

---

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Remitente sandbox: Resend solo entrega al correo dueño de la cuenta, así que el envío "falla" con otro destinatario | `CONTACT_TO_EMAIL` debe ser el correo de la cuenta Resend mientras no haya dominio verificado; se documenta en `.env.example` y `README.md`. |
| `cacheComponents` afecta a Server Actions o a la lectura de `process.env` en render | Leer las variables solo dentro de la acción, no en el render; confirmar en `node_modules/next/dist/docs/` antes de implementar. |
| La clave de Resend se filtra al cliente o al repositorio | La acción vive en un módulo `"use server"`; `.env.local` sigue en `.gitignore` y solo se versiona `.env.example` sin valores. |
| Inyección de cabeceras mediante saltos de línea en `name` o `email` | Sanear `\r` y `\n` antes de usarlos en el asunto; `email` se valida con formato estricto. |
| Spam masivo que agote la cuota gratuita de Resend | Honeypot y límites de longitud; rate limit queda fuera y se aborda en otro spec si ocurre. |
| El estado `idle` tras éxito conserva el formulario antiguo en el DOM | Usar `key` o `reset()` al volver con "ENVIAR OTRO MENSAJE" y comprobarlo en la verificación del paso 6. |

---

## Lo que **no** entra en este spec

- Correo de confirmación al visitante.
- Dominio propio verificado en Resend.
- Rate limit, CAPTCHA o anti-spam avanzado.
- Persistencia de mensajes en base de datos o panel de administración.
- Plantillas HTML o React Email.
- Enlace a Acerca de en el pie de página.
- Cambios de diseño sobre la plantilla.
- Backend de autenticación real o tests automatizados.

Cada uno de estos puntos, si se aborda, va en su propio spec.
