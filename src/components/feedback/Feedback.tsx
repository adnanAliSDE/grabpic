export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div className="rounded-xl border border-border bg-surface p-6 text-sm text-text-secondary" role="status">
      {label}...
    </div>
  );
}

import type { ReactNode } from "react";

export function ErrorState({
  title = "Something went wrong",
  message,
  action,
}: {
  title?: string;
  message: string;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-danger bg-danger-subtle p-6" role="alert">
      <h2 className="font-semibold text-danger">{title}</h2>
      <p className="mt-2 text-sm text-danger">{message}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </section>
  );
}
