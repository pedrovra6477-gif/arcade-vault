export const SUPABASE_ENV_MESSAGE =
  "Falta la configuración de Supabase: define NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local.";

export function getSupabaseEnv(): {
  url: string;
  publishableKey: string;
} | null {
  // Acceso literal: es lo que permite a Next.js incluir los valores en el bundle del cliente.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !publishableKey) return null;

  return { url, publishableKey };
}
