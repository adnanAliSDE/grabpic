import { describe, expect, it, vi } from "vitest";
import { checkSupabaseConnection } from "../../src/lib/supabase-connection";

describe("checkSupabaseConnection", () => {
  it("reports a successful REST endpoint response", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true });

    await expect(
      checkSupabaseConnection(
        "https://example.supabase.co",
        "sb_publishable_example",
        fetchImpl,
      ),
    ).resolves.toBe(true);

    expect(fetchImpl).toHaveBeenCalledWith(
      "https://example.supabase.co/auth/v1/health",
      {
        headers: {
          apikey: "sb_publishable_example",
        },
      },
    );
  });

  it("reports an unsuccessful REST endpoint response", async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false });

    await expect(
      checkSupabaseConnection(
        "https://example.supabase.co",
        "sb_publishable_example",
        fetchImpl,
      ),
    ).resolves.toBe(false);
  });

  it("reports network failures as unavailable", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error("offline"));

    await expect(
      checkSupabaseConnection(
        "https://example.supabase.co",
        "sb_publishable_example",
        fetchImpl,
      ),
    ).resolves.toBe(false);
  });
});
