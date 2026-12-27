import { supabase } from "../lib/supabase-client";
import type {
  AccessMode,
  EventListItem,
  EventListPage,
  EventSummary,
} from "../types/domain";
import { ApplicationError } from "../types/application-error";

function mapEventListItem(row: Record<string, unknown>): EventListItem {
  const id = row.id ?? row.event_id;
  if (typeof id !== "string" || id.length === 0) {
    throw new ApplicationError("unexpected", "The event response did not include an ID.");
  }

  return {
    id,
    hostId: String(row.host_id ?? row.hostId ?? ""),
    name: String(row.name),
    accessMode: String(row.access_mode) as AccessMode,
    createdAt: String(row.created_at),
  };
}

function mapEvent(row: Record<string, unknown>): EventSummary {
  return {
    ...mapEventListItem(row),
    joinCode: String(row.join_code),
  };
}

export const eventRepository = {
  async create(name: string, accessMode: AccessMode): Promise<EventSummary> {
    const { data, error } = await supabase.rpc("create_event", {
      p_name: name,
      p_access_mode: accessMode,
    });
    if (error) {
      if (error.code === "PGRST202") {
        throw new ApplicationError(
          "unexpected",
          "The event database setup is not active. Apply the latest Supabase migration and retry.",
        );
      }
      throw new ApplicationError(
        error.message.includes("invalid_name") ? "invalid_name" : "unexpected",
        error.message,
      );
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) {
      throw new ApplicationError("unexpected", "The event was not created.");
    }
    return mapEvent(row as Record<string, unknown>);
  },

  async join(joinCode: string): Promise<EventSummary> {
    const { data, error } = await supabase.rpc("join_event", {
      p_join_code: joinCode,
    });
    if (error) {
      const code =
        error.message.includes("invalid_join_code")
          ? "invalid_join_code"
          : error.message.includes("email_not_allowed")
            ? "email_not_allowed"
            : "unexpected";
      throw new ApplicationError(code, error.message);
    }
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) {
      throw new ApplicationError("invalid_join_code", "The join code is invalid.");
    }
    return {
      id: String(row.event_id),
      hostId: "",
      name: String(row.event_name),
      joinCode,
      accessMode: String(row.access_mode) as AccessMode,
      createdAt: "",
    };
  },

  async get(eventId: string): Promise<EventSummary | null> {
    const { data, error } = await supabase
      .from("events")
      .select("id,host_id,name,join_code,access_mode,created_at")
      .eq("id", eventId)
      .maybeSingle();
    if (error) {
      throw new ApplicationError("unexpected", error.message);
    }
    return data ? mapEvent(data as Record<string, unknown>) : null;
  },

  async listMine(offset: number, pageSize: number): Promise<EventListPage> {
    if (
      !Number.isInteger(offset) ||
      offset < 0 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 100
    ) {
      throw new ApplicationError("validation", "Invalid event list page.");
    }

    const { data, error } = await supabase
      .from("events")
      .select("id,host_id,name,access_mode,created_at")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .range(offset, offset + pageSize);
    if (error) throw new ApplicationError("unexpected", error.message);

    const rows = (data ?? []) as Record<string, unknown>[];
    return {
      events: rows.slice(0, pageSize).map(mapEventListItem),
      hasMore: rows.length > pageSize,
    };
  },

  async updateAllowlist(eventId: string, email: string, remove = false) {
    if (remove) {
      const { error } = await supabase
        .from("allowed_emails")
        .delete()
        .eq("event_id", eventId)
        .eq("email", email);
      if (error) throw new ApplicationError("unexpected", error.message);
      return;
    }
    const { error } = await supabase
      .from("allowed_emails")
      .upsert({ event_id: eventId, email }, { onConflict: "event_id,email" });
    if (error) throw new ApplicationError("unexpected", error.message);
  },

  async listAllowlist(eventId: string): Promise<string[]> {
    const { data, error } = await supabase
      .from("allowed_emails")
      .select("email")
      .eq("event_id", eventId)
      .order("email");
    if (error) throw new ApplicationError("unexpected", error.message);
    return (data ?? []).map((row) => String(row.email));
  },

  async delete(eventId: string): Promise<void> {
    const prefix = `events/${eventId}`;
    async function removePrefix(currentPrefix: string) {
      const { data, error } = await supabase.storage
        .from("event-photos")
        .list(currentPrefix);
      if (error) throw new ApplicationError("network", error.message);
      const files = (data ?? []).filter((item) => item.name && !item.name.endsWith("."));
      const folders = (data ?? []).filter((item) => item.id === null);
      for (const folder of folders) {
        await removePrefix(`${currentPrefix}/${folder.name}`);
      }
      if (files.length > 0) {
        const paths = files.map((item) => `${currentPrefix}/${item.name}`);
        const { error: removeError } = await supabase.storage
          .from("event-photos")
          .remove(paths);
        if (removeError) throw new ApplicationError("network", removeError.message);
      }
    }
    await removePrefix(prefix);
    const { error } = await supabase.rpc("delete_event", {
      p_event_id: eventId,
    });
    if (error) throw new ApplicationError("unexpected", error.message);
  },
};
