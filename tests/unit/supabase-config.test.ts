import { describe, expect, it } from "vitest";
import {
  getSupabaseAppUrl,
  getSupabasePublicConfig,
} from "../../src/lib/supabase-config";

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

  describe("getSupabaseAppUrl", () => {
    it("uses the configured production URL", () => {
      expect(
        getSupabaseAppUrl(
          "https://grabpic.netlify.app/",
          "http://localhost:5173",
        ),
      ).toBe("https://grabpic.netlify.app/");
    });

    it("uses the browser origin when no override is configured", () => {
      expect(
        getSupabaseAppUrl(undefined, "http://localhost:5173"),
      ).toBe("http://localhost:5173");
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
