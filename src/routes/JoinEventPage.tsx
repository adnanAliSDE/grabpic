import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { PageFrame } from "../components/layout/AppShell";
import { LoadingState, ErrorState } from "../components/feedback/Feedback";
import { eventService } from "../services/event-service";

export function JoinEventPage() {
  const { joinCode } = useParams();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  async function join() {
    if (!joinCode) return;
    setJoining(true);
    setError(null);
    try {
      const event = await eventService.joinEvent(joinCode);
      navigate(`/events/${event.id}`, { replace: true });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not join this event.");
    } finally {
      setJoining(false);
    }
  }

  useEffect(() => {
    void join();
  }, [joinCode]);

  return (
    <PageFrame title="Join event" description="Your account is checked before membership is granted.">
      {joining ? <LoadingState label="Joining event" /> : null}
      {error ? (
        <ErrorState
          title="Could not join"
          message={error}
          action={
            <button
              type="button"
              className="min-h-11 rounded-md border border-border bg-surface px-4 text-sm"
              onClick={() => void join()}
            >
              Try again
            </button>
          }
        />
      ) : null}
    </PageFrame>
  );
}
