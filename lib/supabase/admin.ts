// Service-role Supabase client.
// Bypasses RLS — only use server-side, never expose the key to the client.

import { createClient } from "@supabase/supabase-js";
import { assertEnv } from "@/lib/utils";

export function createAdminClient() {
  return createClient(
    assertEnv("NEXT_PUBLIC_SUPABASE_URL"),
    assertEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
}
