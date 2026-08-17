/**
 * Environment access with graceful degradation: the app must boot (and
 * `pnpm build` must pass) with no .env at all, showing setup guidance
 * instead of crashing.
 */

export type SupabaseConfig = {
  url: string;
  anonKey: string;
};

export function supabaseConfig(): SupabaseConfig | null {
  // NEXT_PUBLIC_* values are inlined at build time, so these must be read
  // as static property accesses, not dynamic lookups.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return supabaseConfig() !== null;
}

/** Server-only. Throws when called from the browser bundle. */
export function serviceRoleKey(): string | null {
  if (typeof window !== "undefined") {
    throw new Error("serviceRoleKey() must never be called in the browser");
  }
  return process.env.SUPABASE_SERVICE_ROLE_KEY ?? null;
}
