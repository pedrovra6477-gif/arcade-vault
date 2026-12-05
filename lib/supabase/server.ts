import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { getSupabaseEnv, SUPABASE_ENV_MESSAGE } from "./env";

// Cliente para Server Components, Server Actions y Route Handlers.
// Crea uno en cada petición: no lo guardes en una variable global.
export async function createClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();

  const env = getSupabaseEnv();
  if (!env) throw new Error(SUPABASE_ENV_MESSAGE);

  return createServerClient(env.url, env.publishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Un Server Component no puede escribir cookies. Se ignora porque
          // el proxy ya las refresca en cada petición.
        }
      },
    },
  });
}
