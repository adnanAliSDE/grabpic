export type SupabasePublicConfig = {
  url: string;
  anonKey: string;
};

export function getSupabaseAppUrl(
  configuredUrl: string | undefined,
  browserOrigin: string,
): string {
  return configuredUrl?.trim() || browserOrigin;
}

export function getSupabasePublicConfig(
  url: string | undefined,
  anonKey: string | undefined,
): SupabasePublicConfig {
  if (!url || !anonKey) {
    throw new Error("Missing Supabase environment configuration");
  }

  return { url, anonKey };
}
