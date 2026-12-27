import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { PageFrame } from "../components/layout/AppShell";
import { LoadingState, ErrorState } from "../components/feedback/Feedback";
import { memberService } from "../services/member-service";
import { photoRepository } from "../repositories/photo-repository";
import type { MatchedPhoto } from "../types/domain";

type GalleryItem = MatchedPhoto & { thumbnailUrl: string };

export function MyPhotosPage() {
  const { eventId } = useParams();
  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<GalleryItem | null>(null);

  async function load() {
    if (!eventId) return;
    setLoading(true);
    setError(null);
    try {
      const matches = await memberService.getMyPhotos(eventId);
      const withUrls = await Promise.all(
        matches.map(async (match) => ({
          ...match,
          thumbnailUrl: await photoRepository.signedUrl(match.thumbnailPath),
        })),
      );
      setItems(withUrls);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load matching photos.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [eventId]);

  function toggleSelected(photoId: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(photoId)) next.delete(photoId);
      else next.add(photoId);
      return next;
    });
  }

  async function download(photo: GalleryItem) {
    const url = await photoRepository.signedUrl(photo.originalPath);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `grabpic-${photo.photoId}.jpg`;
    anchor.click();
  }

  async function downloadSelected() {
    for (const item of items.filter((photo) => selected.has(photo.photoId))) {
      await download(item);
    }
  }

  return (
    <PageFrame
      title="My Photos"
      description={
        items.length > 0
          ? `${items.length} matched photo${items.length === 1 ? "" : "s"}`
          : "Photos matched to your registered selfie"
      }
    >
      {loading ? <LoadingState label="Finding your photos" /> : null}
      {error ? (
        <ErrorState
          title="Could not find matches"
          message={error}
          action={
            <Link
              to={`/events/${eventId}/selfie`}
              className="inline-flex min-h-11 items-center rounded-md border border-border bg-surface px-4 text-sm"
            >
              Register selfie
            </Link>
          }
        />
      ) : null}
      {!loading && !error && items.length === 0 ? (
        <section className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
          <h2 className="font-semibold">No matching photos yet</h2>
          <p className="mx-auto mt-2 max-w-prose text-sm text-text-secondary">
            Register a selfie or upload more photos, then refresh this gallery.
          </p>
          <div className="mt-4 flex justify-center gap-3">
            <Link
              to={`/events/${eventId}/selfie`}
              className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-foreground"
            >
              Register selfie
            </Link>
            <button
              type="button"
              onClick={() => void load()}
              className="min-h-11 rounded-md border border-border px-4 text-sm"
            >
              Refresh
            </button>
          </div>
        </section>
      ) : null}

      {items.length > 0 ? (
        <>
          <div className="flex items-center justify-between">
            <p className="text-sm text-text-secondary">{selected.size} selected</p>
            <div className="flex gap-2">
              {selected.size > 0 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setSelected(new Set())}
                    className="min-h-11 rounded-md border border-border px-3 text-sm"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => void downloadSelected()}
                    className="min-h-11 rounded-md bg-accent px-3 text-sm text-accent-foreground"
                  >
                    Download selected
                  </button>
                </>
              ) : null}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {items.map((item) => (
              <article key={item.photoId} className="overflow-hidden rounded-lg border border-border bg-surface">
                <button
                  type="button"
                  className="block w-full"
                  onClick={() => setPreview(item)}
                  aria-label="Preview photo"
                >
                  <img
                    src={item.thumbnailUrl}
                    alt="Event photograph matched to this user"
                    className="aspect-square w-full object-cover"
                  />
                </button>
                <label className="flex min-h-11 items-center gap-2 px-3 text-sm">
                  <input
                    type="checkbox"
                    checked={selected.has(item.photoId)}
                    onChange={() => toggleSelected(item.photoId)}
                  />
                  Select
                </label>
              </article>
            ))}
          </div>
        </>
      ) : null}

      {preview ? (
        <dialog open className="fixed inset-0 m-auto max-h-[90vh] max-w-3xl rounded-xl border border-border bg-surface p-4">
          <h2 className="sr-only">Photo preview</h2>
          <img
            src={preview.thumbnailUrl}
            alt="Preview of an event photograph matched to this user"
            className="max-h-[70vh] w-full object-contain"
          />
          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => void download(preview)}
              className="min-h-11 rounded-md bg-accent px-4 text-sm text-accent-foreground"
            >
              Download photo
            </button>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="min-h-11 rounded-md border border-border px-4 text-sm"
            >
              Close
            </button>
          </div>
        </dialog>
      ) : null}
    </PageFrame>
  );
}
