import { describe, expect, it } from "vitest";
import { getSupabasePublicConfig } from "../../src/lib/supabase-config";

describe("getSupabasePublicConfig", () => {
  it("returns the configured public URL and key", () => {
    expect(
      getSupabasePublicConfig(
        "https://example.supabase.co",
        "sb_publishable_example",
      ),
    ).toEqual({
      url: "https://example.supabase.co",
      anonKey: "sb_publishable_example",
    });
  });

  it("rejects a missing URL", () => {
    expect(() =>
      getSupabasePublicConfig(undefined, "sb_publishable_example"),
    ).toThrow("Missing Supabase environment configuration");
  });

  it("rejects a missing key", () => {
    expect(() =>
      getSupabasePublicConfig("https://example.supabase.co", undefined),
    ).toThrow("Missing Supabase environment configuration");
  });
});
