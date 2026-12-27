import { ArrowUpRight, CalendarDays, Images, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ErrorState, LoadingState } from "../components/feedback/Feedback";
import { PageFrame } from "../components/layout/AppShell";
import { useAuth } from "../features/auth/AuthProvider";
import { eventService } from "../services/event-service";
import type { EventListItem } from "../types/domain";

const PAGE_SIZE = 12;

const createEventLinkClass =
  "inline-flex min-h-11 items-center justify-center rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

function getErrorMessage(caught: unknown): string {
  return caught instanceof Error
    ? caught.message
    : "Your events could not be loaded. Please try again.";
}

function formatCreatedAt(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export function EventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState<EventListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    void eventService
      .listMyEvents(0, PAGE_SIZE)
      .then((page) => {
        if (!active) return;
        setEvents(page.events);
        setHasMore(page.hasMore);
      })
      .catch((caught) => {
        if (active) setError(getErrorMessage(caught));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [retryCount]);

  function retryInitialLoad() {
    setLoading(true);
    setError(null);
    setRetryCount((count) => count + 1);
  }

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await eventService.listMyEvents(events.length, PAGE_SIZE);
      setEvents((current) => [...current, ...page.events]);
      setHasMore(page.hasMore);
    } catch (caught) {
      setLoadMoreError(getErrorMessage(caught));
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <PageFrame
      title="Your events"
      description="Events you host or have joined, all in one place."
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <p className="max-w-prose text-sm text-text-secondary">
          Open an event to continue to its photos and sharing tools.
        </p>
        <Link to="/events/new" className={createEventLinkClass}>
          <Plus className="mr-2 size-4" aria-hidden="true" />
          Create event
        </Link>
      </div>

      {loading ? <LoadingState label="Loading your events" /> : null}

      {!loading && error ? (
        <ErrorState
          title="Your events could not be loaded"
          message={error}
          action={
            <button
              type="button"
              className="min-h-11 rounded-md border border-danger bg-surface px-4 text-sm font-medium text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              onClick={retryInitialLoad}
            >
              Try again
            </button>
          }
        />
      ) : null}

      {!loading && !error && events.length === 0 ? (
        <section className="rounded-xl border border-border bg-surface p-8 text-center shadow-card sm:p-12">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-accent-subtle text-accent">
            <Images className="size-7" aria-hidden="true" />
          </span>
          <h2 className="mt-5 text-xl font-semibold">No events yet</h2>
          <p className="mx-auto mt-2 max-w-prose text-sm text-text-secondary">
            Create your first event, or open a shared event link while signed in
            to join one.
          </p>
          <Link to="/events/new" className={`${createEventLinkClass} mt-6`}>
            <Plus className="mr-2 size-4" aria-hidden="true" />
            Create your first event
          </Link>
        </section>
      ) : null}

      {!loading && !error && events.length > 0 ? (
        <>
          <p
            className="text-sm text-text-secondary"
            role="status"
            aria-live="polite"
          >
            Showing {events.length} events{hasMore ? " so far" : ""}
          </p>
          <ul
            aria-label="Your events"
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {events.map((event) => (
              <li key={event.id}>
                <Link
                  to={`/events/${event.id}`}
                  aria-label={`Open event ${event.name}`}
                  className="group flex h-full flex-col justify-between rounded-xl border border-border bg-surface p-5 shadow-card hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <span className="flex size-10 items-center justify-center rounded-lg bg-accent-subtle text-accent">
                        <CalendarDays className="size-5" aria-hidden="true" />
                      </span>
                      <span className="rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-text-secondary">
                        {event.hostId === user?.id ? "Host" : "Member"}
                      </span>
                    </div>
                    <h2 className="mt-5 break-words text-lg font-semibold group-hover:text-accent">
                      {event.name}
                    </h2>
                    <p className="mt-2 text-sm text-text-secondary">
                      {event.accessMode === "link"
                        ? "Anyone with the event link"
                        : "Allowed email addresses"}
                    </p>
                  </div>
                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-border pt-4 text-sm">
                    <time
                      dateTime={event.createdAt}
                      className="text-text-secondary"
                    >
                      Created {formatCreatedAt(event.createdAt)}
                    </time>
                    <span className="inline-flex items-center gap-1 font-medium text-accent">
                      Open event
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>

          {loadMoreError ? (
            <ErrorState
              title="Could not load more events"
              message={loadMoreError}
              action={
                <button
                  type="button"
                  className="min-h-11 rounded-md border border-danger bg-surface px-4 text-sm font-medium text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  onClick={() => void loadMore()}
                >
                  Try again
                </button>
              }
            />
          ) : null}

          {hasMore ? (
            <div className="flex justify-center">
              <button
                type="button"
                className="min-h-11 rounded-md border border-border bg-surface px-5 text-sm font-medium hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
                disabled={loadingMore}
                aria-busy={loadingMore}
                onClick={() => void loadMore()}
              >
                {loadingMore ? "Loading more events..." : "Load more events"}
              </button>
            </div>
          ) : null}
        </>
      ) : null}
    </PageFrame>
  );
}
