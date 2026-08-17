"use client";

import { createBrowserClient } from "@supabase/ssr";
import { supabaseConfig } from "@/lib/env";
import type { Database } from "@/lib/database.types";

/**
 * Browser Supabase client. Returns null when env is not configured so the
 * UI can render setup guidance instead of crashing.
 */
export function createClient() {
  const config = supabaseConfig();
  if (!config) return null;
  return createBrowserClient<Database>(config.url, config.anonKey);
}
