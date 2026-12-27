import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { PageFrame } from "../components/layout/AppShell";
import { eventService } from "../services/event-service";
import type { AccessMode } from "../types/domain";

export function CreateEventPage() {
  const [name, setName] = useState("");
  const [accessMode, setAccessMode] = useState<AccessMode>("link");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await eventService.createEvent(name, accessMode);
      navigate(`/events/${created.id}`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create the event.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <PageFrame title="Create event" description="Set the name and who may join.">
        <form
          className="space-y-5 rounded-xl border border-border bg-surface p-6 shadow-card"
          onSubmit={submit}
        >
          <div>
            <label className="block text-sm font-medium" htmlFor="event-name">
              Event name
            </label>
            <input
              id="event-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-md border border-border bg-surface px-3"
              placeholder="Summer reunion"
              required
            />
          </div>
          <fieldset>
            <legend className="text-sm font-medium">Who can join</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {(["link", "allowlist"] as AccessMode[]).map((mode) => (
                <label
                  key={mode}
                  className={`rounded-lg border p-4 text-sm ${
                    accessMode === mode
                      ? "border-accent bg-accent-subtle"
                      : "border-border bg-surface"
                  }`}
                >
                  <input
                    type="radio"
                    name="access-mode"
                    value={mode}
                    checked={accessMode === mode}
                    onChange={() => setAccessMode(mode)}
                    className="mr-2"
                  />
                  {mode === "link" ? "Anyone with the link" : "Allowed email addresses"}
                </label>
              ))}
            </div>
          </fieldset>
          {error ? (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={submitting || !name.trim()}
            className="min-h-11 w-full rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground disabled:opacity-60"
          >
            {submitting ? "Creating..." : "Create event"}
          </button>
        </form>
      </PageFrame>
    </div>
  );
}
