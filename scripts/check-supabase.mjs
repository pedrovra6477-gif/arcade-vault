// Comprueba la conexión con el proyecto Supabase.
// Uso: npm run supabase:check

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

function fail(reason) {
  // Algunos errores de fetch incluyen el valor de las cabeceras: se oculta la clave.
  const safeReason = publishableKey
    ? reason.replaceAll(publishableKey, "[clave oculta]")
    : reason;
  console.error(`ERROR: ${safeReason}`);
  process.exitCode = 1;
}

async function check() {
  const missing = [
    !url && "NEXT_PUBLIC_SUPABASE_URL",
    !publishableKey && "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ].filter(Boolean);

  if (missing.length > 0) {
    fail(`faltan variables en .env.local: ${missing.join(", ")}`);
    return;
  }

  let response;
  try {
    response = await fetch(`${url.replace(/\/+$/, "")}/auth/v1/settings`, {
      headers: { apikey: publishableKey },
      signal: AbortSignal.timeout(10_000),
    });
  } catch (error) {
    const detail = error.cause?.message || error.cause?.code || error.message;
    fail(`no se pudo conectar con Supabase (${detail})`);
    return;
  }

  if (response.status !== 200) {
    fail(
      `Supabase respondió ${response.status} ${response.statusText}. Revisa la URL y la clave publicable.`,
    );
    return;
  }

  console.log("OK");
}

await check();
