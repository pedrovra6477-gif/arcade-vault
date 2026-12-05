## Arcade Vault

Es una plataforma para jugar online y competir por la mayor cantidad de puntos.

## Usa Spec Driven Design

Basado en /spec y /spec-impl

Siguiendo las buenas practicas recomendadas aquí:
https://github.com/Klerith/fernando-skills

## Skills usadas

```bash
npx skills@latest add Klerith/fernando-skills
```

## Comandos

```bash
npm run dev     # next dev
npm run build   # next build
npm run start   # next start (después del build)
npm run lint    # eslint (flat config, eslint.config.mjs)
npm run supabase:check  # comprueba la conexión con Supabase
```

## Supabase

La aplicación tiene integrada la base de [Supabase](https://supabase.com) (SDK, clientes y proxy de sesión). Ninguna pantalla la consume todavía.

### Variables

Copia `.env.example` a `.env.local` y rellena estos valores desde el panel del proyecto (botón **Connect**):

| Variable | Obligatoria | Uso |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Sí | URL de la API del proyecto. |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Sí | Clave publicable (`sb_publishable_…`). Es visible en el cliente por diseño. |

Nunca pongas una clave secreta (`sb_secret_…` o `service_role`) ni la contraseña de la base de datos en una variable `NEXT_PUBLIC_`. Next.js incluye esos valores en el bundle del navegador durante el build, así que si los cambias hay que volver a compilar.

### Comprobar la conexión

```bash
npm run supabase:check
```

Imprime `OK` si el proyecto responde. Si falta una variable, falla la red o la respuesta no es 200, explica el motivo (sin mostrar la clave) y sale con código 1. Requiere que exista `.env.local`.

### Qué cliente usar

| Dónde | Import | Uso |
| --- | --- | --- |
| Client Components | `@/lib/supabase/client` | `const supabase = createClient();` |
| Server Components, Server Actions y Route Handlers | `@/lib/supabase/server` | `const supabase = await createClient();` |

- Si falta alguna variable, ambos lanzan un error que nombra las variables esperadas.
- Crea el cliente de servidor en cada petición; no lo guardes en una variable global.
- Con `cacheComponents` activado, cualquier componente que use el cliente de servidor (lee `cookies()`) **debe quedar dentro de `<Suspense>`**:

```tsx
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";

async function Usuario() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return <p>{data?.claims.email ?? "Invitado"}</p>;
}

export default function Page() {
  return (
    <Suspense fallback={<p>Cargando…</p>}>
      <Usuario />
    </Suspense>
  );
}
```

### Proxy de sesión

`proxy.ts` (en Next 16 sustituye a `middleware.ts`) refresca las cookies de sesión en cada petición mediante `lib/supabase/proxy.ts`. No protege rutas ni redirige. Si faltan las variables, deja pasar la petición y escribe un aviso en la consola del servidor.

En el servidor, para saber quién es el usuario usa `supabase.auth.getClaims()`, nunca `getSession()`.

### Cambios de esquema

Todavía no hay tablas ni migraciones. A partir del primer spec que las necesite:

1. El esquema se cambia con SQL versionado en `supabase/migrations/` (la carpeta se crea con la primera migración).
2. Cada migración se aplica al proyecto remoto con el MCP de Supabase (configurado en `.mcp.json`).
3. No se hacen cambios de esquema solo desde el panel, ni se usa la CLI de Supabase con Docker.

## Formulario de contacto (Resend)

La página `/acerca` envía los mensajes del formulario por correo con [Resend](https://resend.com) desde una Server Action (`app/acerca/actions.ts`).

1. Copia `.env.example` a `.env.local`.
2. Rellena las variables (solo se leen en el servidor):

| Variable | Obligatoria | Uso |
| --- | --- | --- |
| `RESEND_API_KEY` | Sí | Clave de la API de Resend. |
| `CONTACT_TO_EMAIL` | Sí | Bandeja del equipo que recibe los mensajes. |
| `CONTACT_FROM_EMAIL` | No | Remitente. Por defecto `Arcade Vault <onboarding@resend.dev>`. |

> Con el remitente sandbox (`onboarding@resend.dev`) Resend **solo entrega al correo dueño de la cuenta**, así que `CONTACT_TO_EMAIL` debe ser ese correo mientras no haya un dominio verificado. Al verificar un dominio propio basta con cambiar `CONTACT_FROM_EMAIL`.

3. Reinicia `npm run dev` para que Next.js cargue las variables.

Si falta alguna variable obligatoria, el formulario muestra un error genérico y el detalle se registra en la consola del servidor.
