import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import { getSupabaseEnv, SUPABASE_ENV_MESSAGE } from "./env";

// Refresca las cookies de sesión de Supabase. No protege rutas ni redirige.
export async function updateSession(
  request: NextRequest,
): Promise<NextResponse> {
  const env = getSupabaseEnv();
  if (!env) {
    console.warn(`[supabase] ${SUPABASE_ENV_MESSAGE}`);
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  try {
    const supabase = createServerClient(env.url, env.publishableKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          // En la petición, para que el renderizado vea las cookies nuevas.
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          // En la respuesta, para que el navegador las guarde.
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          // Cabeceras de caché: evitan que una CDN comparta la sesión.
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    });

    // No añadir código entre la creación del cliente y getClaims().
    await supabase.auth.getClaims();
  } catch (error) {
    // Un fallo de Supabase no debe tumbar la web.
    console.warn("[supabase] No se pudo refrescar la sesión:", error);
  }

  return response;
}
