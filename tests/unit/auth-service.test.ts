import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const authMocks = vi.hoisted(() => ({
  signInWithOtp: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("../../src/lib/supabase-client", () => ({
  supabase: { auth: authMocks },
}));

import { authService } from "../../src/services/auth-service";

describe("authService", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("signs in with the submitted email and password", async () => {
    authMocks.signInWithPassword.mockResolvedValue({ error: null });

    await authService.signInWithPassword("person@example.com", "secret");

    expect(authMocks.signInWithPassword).toHaveBeenCalledWith({
      email: "person@example.com",
      password: "secret",
    });
  });

  it("surfaces password sign-in errors", async () => {
    const error = new Error("Invalid login credentials");
    authMocks.signInWithPassword.mockResolvedValue({ error });

    await expect(
      authService.signInWithPassword("person@example.com", "wrong"),
    ).rejects.toBe(error);
  });

  it("sends account confirmation to the auth callback", async () => {
    vi.stubGlobal("window", {
      location: { origin: "http://localhost:5173" },
    });
    authMocks.signUp.mockResolvedValue({ error: null });

    await authService.signUpWithPassword("person@example.com", "secret");

    expect(authMocks.signUp).toHaveBeenCalledWith({
      email: "person@example.com",
      password: "secret",
      options: {
        emailRedirectTo: expect.stringMatching(/\/auth$/),
      },
    });
  });

  it("keeps email link sign-in available", async () => {
    vi.stubGlobal("window", {
      location: { origin: "http://localhost:5173" },
    });
    authMocks.signInWithOtp.mockResolvedValue({ error: null });

    await authService.signInWithEmail("person@example.com");

    expect(authMocks.signInWithOtp).toHaveBeenCalledWith({
      email: "person@example.com",
      options: {
        emailRedirectTo: expect.stringMatching(/\/auth$/),
      },
    });
  });
});
