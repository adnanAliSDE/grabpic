import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "./supabase-config";

export const supabasePublicConfig = getSupabasePublicConfig(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
);

export const supabase = createClient(
  supabasePublicConfig.url,
  supabasePublicConfig.anonKey,
);
