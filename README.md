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
```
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
