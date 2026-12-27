import { Link } from "react-router-dom";
import { Camera, Images, LogIn, Sparkles, Users } from "lucide-react";
import { useAuth } from "../features/auth/AuthProvider";

export function HomePage() {
  const { user } = useAuth();
  return (
    <div className="grid min-h-[calc(100vh-8rem)] items-center">
      <section className="overflow-hidden rounded-xl border border-border bg-surface shadow-card">
        <div className="grid lg:grid-cols-[1.2fr_0.8fr]">
          <div className="p-6 sm:p-10 lg:p-12">
            <p className="text-sm font-medium text-accent">Event photo sharing</p>
            <h1 className="mt-3 max-w-xl text-3xl font-semibold sm:text-5xl">
              Every shared moment, organized around the people in it.
            </h1>
            <p className="mt-5 max-w-prose text-base text-text-secondary">
              Create an event, invite guests and let each person find the photographs
              that contain their face.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {user ? (
                <Link
                  to="/events/new"
                  className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
                >
                  <Camera className="mr-2 size-4" aria-hidden="true" />
                  Create event
                </Link>
              ) : (
                <Link
                  to="/auth"
                  className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground hover:bg-accent-hover"
                >
                  <LogIn className="mr-2 size-4" aria-hidden="true" />
                  Sign in
                </Link>
              )}
            </div>
          </div>
          <div className="flex min-h-64 items-center justify-center border-t border-border bg-accent-subtle p-8 lg:border-l lg:border-t-0">
            <div className="grid grid-cols-2 gap-3" aria-hidden="true">
              <div className="flex aspect-square w-24 items-center justify-center rounded-lg border border-accent/20 bg-surface text-accent sm:w-32">
                <Images className="size-10 sm:size-12" strokeWidth={1.5} />
              </div>
              <div className="flex aspect-square w-24 items-center justify-center rounded-lg border border-accent/20 bg-surface text-accent sm:w-32">
                <Users className="size-10 sm:size-12" strokeWidth={1.5} />
              </div>
              <div className="flex aspect-square w-24 items-center justify-center rounded-lg border border-accent/20 bg-surface text-accent sm:w-32">
                <Camera className="size-10 sm:size-12" strokeWidth={1.5} />
              </div>
              <div className="flex aspect-square w-24 items-center justify-center rounded-lg border border-accent/20 bg-surface text-accent sm:w-32">
                <Sparkles className="size-10 sm:size-12" strokeWidth={1.5} />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
