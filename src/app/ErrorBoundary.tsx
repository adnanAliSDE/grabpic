import { Component, type ErrorInfo, type ReactNode } from "react";

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("GrabPic application error", error, info);
  }

  render() {
    if (this.state.failed) {
      return (
        <main className="mx-auto flex min-h-screen max-w-xl items-center px-4">
          <section className="w-full rounded-xl border border-danger bg-danger-subtle p-6">
            <h1 className="text-xl font-semibold text-danger">GrabPic could not open</h1>
            <p className="mt-2 text-sm text-danger">
              Reload the page. Your local queue and account session are preserved.
            </p>
            <button
              type="button"
              className="mt-4 min-h-11 rounded-md bg-accent px-4 text-accent-foreground"
              onClick={() => window.location.reload()}
            >
              Reload
            </button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
