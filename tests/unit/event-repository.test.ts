import { beforeEach, describe, expect, it, vi } from "vitest";

const supabaseMocks = vi.hoisted(() => ({
  rpc: vi.fn(),
}));

vi.mock("../../src/lib/supabase-client", () => ({
  supabase: { rpc: supabaseMocks.rpc },
}));

import { eventRepository } from "../../src/repositories/event-repository";

describe("eventRepository", () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it("maps the create_event event_id into the event summary id", async () => {
    const eventId = "8e03978e-40d5-43e8-bc93-6894a57f9324";
    supabaseMocks.rpc.mockResolvedValue({
      data: [
        {
          event_id: eventId,
          name: "Summer reunion",
          join_code: "secure-join-code",
          access_mode: "link",
          created_at: "2026-12-27T12:00:00Z",
        },
      ],
      error: null,
    });

    await expect(
      eventRepository.create("Summer reunion", "link"),
    ).resolves.toMatchObject({ id: eventId });
  });

  it("rejects an event response without an identifier", async () => {
    supabaseMocks.rpc.mockResolvedValue({
      data: [{ name: "Summer reunion" }],
      error: null,
    });

    await expect(eventRepository.create("Summer reunion", "link")).rejects.toThrow(
      "The event response did not include an ID.",
    );
  });
});
