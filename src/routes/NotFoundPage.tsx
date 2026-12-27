import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <section className="mx-auto max-w-md rounded-xl border border-border bg-surface p-8 text-center">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-text-secondary">The route may have changed or the link may be incomplete.</p>
      <Link
        to="/"
        className="mt-5 inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground"
      >
        Return home
      </Link>
    </section>
  );
}
