import { createClient } from "@supabase/supabase-js";

// Server-only client. Uses the SERVICE ROLE key which bypasses RLS.
// NEVER import this file into a "use client" component — it must only
// run in API routes / server components, where env vars stay private.
export function supabaseServer() {
  const url = process.env.SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!url || !serviceKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables"
    );
  }
  return createClient(url, serviceKey, {
    auth: { persistSession: false },
  });
}
