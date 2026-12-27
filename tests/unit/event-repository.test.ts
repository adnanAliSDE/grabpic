import { beforeEach, describe, expect, it, vi } from "vitest";

const supabaseMocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  from: vi.fn(),
}));

vi.mock("../../src/lib/supabase-client", () => ({
  supabase: { rpc: supabaseMocks.rpc, from: supabaseMocks.from },
}));

import { eventRepository } from "../../src/repositories/event-repository";

function mockEventQuery(data: Record<string, unknown>[]) {
  const query = {
    select: vi.fn(),
    order: vi.fn(),
    range: vi.fn(),
  };
  query.select.mockReturnValue(query);
  query.order.mockReturnValue(query);
  query.range.mockResolvedValue({ data, error: null });
  supabaseMocks.from.mockReturnValue(query);
  return query;
}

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

  it("returns member events in stable pages without loading invite codes", async () => {
    const firstEvent = {
      id: "8e03978e-40d5-43e8-bc93-6894a57f9324",
      host_id: "a5e39eaa-fc54-4dd0-83cb-c9484700f98a",
      name: "Summer reunion",
      access_mode: "link",
      created_at: "2026-12-27T12:00:00Z",
    };
    const secondEvent = {
      ...firstEvent,
      id: "78c17e15-24dd-4f36-96ac-a90c0709809b",
      name: "Winter party",
    };
    const query = mockEventQuery([firstEvent, secondEvent]);

    await expect(eventRepository.listMine(0, 1)).resolves.toEqual({
      events: [
        {
          id: firstEvent.id,
          hostId: firstEvent.host_id,
          name: firstEvent.name,
          accessMode: "link",
          createdAt: firstEvent.created_at,
        },
      ],
      hasMore: true,
    });

    expect(supabaseMocks.from).toHaveBeenCalledWith("events");
    expect(query.select).toHaveBeenCalledWith(
      "id,host_id,name,access_mode,created_at",
    );
    expect(query.order).toHaveBeenNthCalledWith(1, "created_at", {
      ascending: false,
    });
    expect(query.order).toHaveBeenNthCalledWith(2, "id", {
      ascending: false,
    });
    expect(query.range).toHaveBeenCalledWith(0, 1);
  });
});
