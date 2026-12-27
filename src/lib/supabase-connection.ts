export type SupabaseConnectionStatus = "checking" | "connected" | "unavailable";

export async function checkSupabaseConnection(
  url: string,
  anonKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<boolean> {
  try {
    const response = await fetchImpl(`${url}/auth/v1/health`, {
      headers: {
        apikey: anonKey,
      },
    });

    return response.ok;
  } catch {
    return false;
  }
}
