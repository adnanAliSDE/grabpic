import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PageFrame } from "../components/layout/AppShell";
import { useAuth } from "../features/auth/AuthProvider";

export function AuthPage() {
  const { user, signInWithEmail } = useAuth();
  const [email, setEmail] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      const state = location.state as { returnTo?: string } | null;
      if (state?.returnTo) {
        navigate(state.returnTo, { replace: true });
      }
    }
  }, [location.state, navigate, user]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    setSending(true);
    try {
      await signInWithEmail(email.trim());
      setSent(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not send the sign-in link.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageFrame
        title="Sign in"
        description="Use an email magic link. No password is needed."
      >
        {sent ? (
          <section className="rounded-xl border border-success bg-success-subtle p-6">
            <h2 className="font-semibold text-success">Check your email</h2>
            <p className="mt-2 text-sm text-text-secondary">
              Open the link on this device to continue.
            </p>
          </section>
        ) : (
          <form
            className="rounded-xl border border-border bg-surface p-6 shadow-card"
            onSubmit={submit}
          >
            <label className="block text-sm font-medium" htmlFor="email">
              Email address
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 min-h-11 w-full rounded-md border border-border bg-surface px-3"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "email-error" : undefined}
              disabled={sending}
            />
            {error ? (
              <p id="email-error" className="mt-2 text-sm text-danger" role="alert">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={sending}
              className="mt-4 min-h-11 w-full rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground disabled:opacity-60"
            >
              {sending ? "Sending link..." : "Send sign-in link"}
            </button>
          </form>
        )}
      </PageFrame>
    </div>
  );
}
