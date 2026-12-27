export type SupabasePublicConfig = {
  url: string;
  anonKey: string;
};

export function getSupabasePublicConfig(
  url: string | undefined,
  anonKey: string | undefined,
): SupabasePublicConfig {
  if (!url || !anonKey) {
    throw new Error("Missing Supabase environment configuration");
  }

  return { url, anonKey };
}
