import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { PageFrame } from "../components/layout/AppShell";
import { useAuth } from "../features/auth/AuthProvider";

type AuthMode = "password" | "signup" | "email-link";

export function AuthPage() {
  const { user, signInWithEmail, signInWithPassword, signUpWithPassword } =
    useAuth();
  const [mode, setMode] = useState<AuthMode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      const state = location.state as { returnTo?: string } | null;
      navigate(state?.returnTo ?? "/", { replace: true });
    }
  }, [location.state, navigate, user]);

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setPassword("");
    setError(null);
    setConfirmation(null);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setConfirmation(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (mode !== "email-link" && !password) {
      setError("Enter your password.");
      return;
    }
    setSending(true);
    try {
      if (mode === "password") {
        await signInWithPassword(email.trim(), password);
      } else if (mode === "signup") {
        await signUpWithPassword(email.trim(), password);
        setConfirmation(
          "If email confirmation is enabled, check your inbox to finish creating your account.",
        );
      } else {
        await signInWithEmail(email.trim());
        setConfirmation("Open the sign-in link we sent to your email.");
      }
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not sign you in.",
      );
    } finally {
      setSending(false);
    }
  }

  const submitLabel =
    mode === "signup"
      ? "Create account"
      : mode === "email-link"
        ? "Send sign-in link"
        : "Sign in";

  return (
    <div className="mx-auto max-w-md space-y-6">
      <PageFrame
        title={mode === "signup" ? "Create your account" : "Welcome to GrabPic"}
        description={
          mode === "email-link"
            ? "Get a secure sign-in link sent to your email."
            : mode === "signup"
              ? "Create an account to share and find event photos."
              : "Sign in to share and find event photos."
        }
      >
        {confirmation ? (
          <section className="rounded-xl border border-success bg-success-subtle p-6">
            <h2 className="font-semibold text-success">Check your email</h2>
            <p className="mt-2 text-sm text-text-secondary">{confirmation}</p>
          </section>
        ) : (
          <section className="space-y-4 rounded-xl border border-border bg-surface p-6 shadow-card">
            <div
              className="grid grid-cols-3 gap-1 rounded-lg bg-surface-muted p-1"
              role="group"
              aria-label="Choose how to continue"
            >
              {(
                [
                  ["password", "Password"],
                  ["signup", "Create account"],
                  ["email-link", "Email link"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  disabled={sending}
                  onClick={() => changeMode(value)}
                  className={`min-h-11 rounded-md px-2 text-xs font-medium sm:text-sm ${
                    mode === value
                      ? "bg-surface text-accent shadow-card"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <form onSubmit={submit}>
              <label className="block text-sm font-medium" htmlFor="email">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="mt-2 min-h-11 w-full rounded-md border border-border bg-surface px-3"
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "auth-error" : undefined}
                disabled={sending}
              />
              {mode !== "email-link" ? (
                <>
                  <label
                    className="mt-4 block text-sm font-medium"
                    htmlFor="password"
                  >
                    Password
                  </label>
                  <input
                    id="password"
                    type="password"
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="mt-2 min-h-11 w-full rounded-md border border-border bg-surface px-3"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "auth-error" : undefined}
                    disabled={sending}
                  />
                </>
              ) : null}
              {error ? (
                <p
                  id="auth-error"
                  className="mt-2 text-sm text-danger"
                  role="alert"
                >
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={sending}
                aria-busy={sending}
                className="mt-4 min-h-11 w-full rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground disabled:opacity-60"
              >
                {sending
                  ? mode === "email-link"
                    ? "Sending link..."
                    : mode === "signup"
                      ? "Creating account..."
                      : "Signing in..."
                  : submitLabel}
              </button>
              <p className="sr-only" aria-live="polite" aria-atomic="true">
                {sending ? `${submitLabel} in progress` : ""}
              </p>
            </form>
          </section>
        )}
      </PageFrame>
    </div>
  );
}
