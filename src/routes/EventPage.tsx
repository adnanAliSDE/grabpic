import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageFrame } from "../components/layout/AppShell";
import { LoadingState, ErrorState } from "../components/feedback/Feedback";
import { useAuth } from "../features/auth/AuthProvider";
import { eventService } from "../services/event-service";
import type { EventSummary } from "../types/domain";

export function EventPage() {
  const { eventId } = useParams();
  const { user } = useAuth();
  const [event, setEvent] = useState<EventSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [allowedEmails, setAllowedEmails] = useState<string[]>([]);
  const [email, setEmail] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!eventId) return;
    setLoading(true);
    void eventService
      .getEvent(eventId)
      .then(async (nextEvent) => {
        setEvent(nextEvent);
        if (nextEvent?.accessMode === "allowlist") {
          setAllowedEmails(await eventService.listAllowedEmails(nextEvent.id));
        }
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load event."))
      .finally(() => setLoading(false));
  }, [eventId]);

  async function copyLink(link: string) {
    try {
      await navigator.clipboard.writeText(link);
      setCopyMessage("Link copied.");
    } catch {
      setCopyMessage(link);
    }
  }

  async function addEmail(formEvent: FormEvent) {
    formEvent.preventDefault();
    if (!event) return;
    try {
      await eventService.addAllowedEmail(event.id, email);
      setAllowedEmails(await eventService.listAllowedEmails(event.id));
      setEmail("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update allowlist.");
    }
  }

  async function removeEmail(address: string) {
    if (!event) return;
    await eventService.removeAllowedEmail(event.id, address);
    setAllowedEmails(await eventService.listAllowedEmails(event.id));
  }

  async function deleteEvent() {
    if (!event) return;
    if (!window.confirm(`Delete ${event.name}? This removes event data and photographs.`)) return;
    await eventService.deleteEvent(event.id);
    navigate("/");
  }

  if (loading) return <LoadingState label="Loading event" />;
  if (error) return <ErrorState message={error} />;
  if (!event) return <ErrorState title="Event not found" message="This event is unavailable or you do not have access." />;

  const joinLink = `${window.location.origin}/join/${event.joinCode}`;
  const isHost = user?.id === event.hostId;

  return (
    <PageFrame title={event.name} description="Share the event or continue to the photo tools.">
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <section className="space-y-4 rounded-xl border border-border bg-surface p-6">
          <div>
            <p className="text-sm text-text-secondary">Access mode</p>
            <p className="mt-1 font-medium">
              {event.accessMode === "link" ? "Anyone with the link" : "Allowed email addresses"}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => navigate(`/events/${event.id}/upload`)}
              className="min-h-11 rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground"
            >
              Upload photos
            </button>
            <button
              type="button"
              onClick={() => navigate(`/events/${event.id}/selfie`)}
              className="min-h-11 rounded-md border border-border px-4 text-sm font-medium"
            >
              Register selfie
            </button>
            <button
              type="button"
              onClick={() => navigate(`/events/${event.id}/my-photos`)}
              className="min-h-11 rounded-md border border-border px-4 text-sm font-medium"
            >
              My Photos
            </button>
          </div>
          {isHost ? (
            <button
              type="button"
              onClick={() => void deleteEvent()}
              className="min-h-11 rounded-md border border-danger px-4 text-sm font-medium text-danger"
            >
              Delete event
            </button>
          ) : null}
        </section>
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="font-semibold">Share this event</h2>
          <div className="mt-4 flex justify-center rounded-lg bg-white p-4">
            <QRCodeSVG value={joinLink} size={180} marginSize={1} />
          </div>
          <button
            type="button"
            onClick={() => void copyLink(joinLink)}
            className="mt-4 min-h-11 w-full rounded-md border border-border px-4 text-sm"
          >
            Copy join link
          </button>
          {copyMessage ? <p className="mt-2 break-all text-sm text-text-secondary">{copyMessage}</p> : null}
        </section>
      </div>

      {isHost && event.accessMode === "allowlist" ? (
        <section className="rounded-xl border border-border bg-surface p-6">
          <h2 className="font-semibold">Allowed email addresses</h2>
          <form className="mt-4 flex gap-3" onSubmit={addEmail}>
            <label className="sr-only" htmlFor="allowlist-email">Email address</label>
            <input
              id="allowlist-email"
              type="email"
              value={email}
              onChange={(inputEvent) => setEmail(inputEvent.target.value)}
              className="min-h-11 min-w-0 flex-1 rounded-md border border-border px-3"
              placeholder="person@example.com"
            />
            <button type="submit" className="min-h-11 rounded-md bg-accent px-4 text-sm text-accent-foreground">
              Add
            </button>
          </form>
          {allowedEmails.length === 0 ? (
            <p className="mt-4 text-sm text-text-secondary">No email addresses are allowed yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-border">
              {allowedEmails.map((address) => (
                <li key={address} className="flex items-center justify-between py-3 text-sm">
                  <span>{address}</span>
                  <button
                    type="button"
                    onClick={() => void removeEmail(address)}
                    className="min-h-11 rounded-md border border-danger px-3 text-danger"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}
    </PageFrame>
  );
}
