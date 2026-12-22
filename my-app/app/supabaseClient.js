import { createClient } from "@supabase/supabase-js";

// The database address comes from settings, not from the code:
// - on your Mac: my-app/.env.local (test database)
// - on Vercel: Settings -> Environment Variables (production database)
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Stop with a clear message instead of silently connecting somewhere else.
if (!supabaseUrl || !supabaseKey) {
  throw new Error(
    "Trūksta NEXT_PUBLIC_SUPABASE_URL arba NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (.env.local arba Vercel nustatymuose).",
  );
}

export const supabase = createClient(supabaseUrl, supabaseKey);