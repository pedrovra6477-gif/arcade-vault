import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

import { getSupabaseEnv, SUPABASE_ENV_MESSAGE } from "./env";

// Cliente para Client Components.
export function createClient(): SupabaseClient {
  const env = getSupabaseEnv();
  if (!env) throw new Error(SUPABASE_ENV_MESSAGE);

  return createBrowserClient(env.url, env.publishableKey);
}
