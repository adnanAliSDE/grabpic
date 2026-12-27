import { useEffect, useState, type ChangeEvent } from "react";
import { useParams } from "react-router-dom";
import { PageFrame } from "../components/layout/AppShell";
import { LoadingState } from "../components/feedback/Feedback";
import { useAuth } from "../features/auth/AuthProvider";
import { queueStore } from "../db/indexeddb/queue-store";
import { hashFile, makeDerivatives } from "../utils/image";
import { detectDescriptors, FACE_MODEL_VERSION } from "../lib/face-model";
import { photoRepository } from "../repositories/photo-repository";
import type { QueueItem } from "../types/domain";

const supportedTypes = ["image/jpeg", "image/png", "image/webp"];
const maxFileBytes = 20 * 1024 * 1024;

export function UploadPage() {
  const { eventId } = useParams();
  const { user } = useAuth();
  const [items, setItems] = useState<QueueItem[]>([]);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!eventId) return;
    void queueStore.listForEvent(eventId).then(setItems);
  }, [eventId]);

  async function processItem(item: QueueItem) {
    const updated: QueueItem = {
      ...item,
      state: "processing",
      attemptCount: item.attemptCount + 1,
      lastError: null,
      updatedAt: Date.now(),
    };
    await queueStore.put(updated);

    try {
      const derivatives = await makeDerivatives(updated.originalBlob);
      let descriptors: number[][] = [];
      try {
        descriptors = await detectDescriptors(derivatives.processingCanvas);
      } catch (caught) {
        if (caught instanceof Error && caught.message.includes("models")) {
          throw caught;
        }
        descriptors = [];
      }

      const ready: QueueItem = {
        ...updated,
        processingBlob: derivatives.processingBlob,
        thumbnailBlob: derivatives.thumbnailBlob,
        descriptors,
        modelVersion: FACE_MODEL_VERSION,
        state: "ready_to_upload",
        updatedAt: Date.now(),
      };
      await queueStore.put(ready);

      const reservation = await photoRepository.reserve(
        ready.eventId,
        ready.sha256,
      );
      const uploading: QueueItem = {
        ...ready,
        state: "uploading",
        photoId: reservation.photoId,
        originalPath: reservation.originalPath,
        thumbnailPath: reservation.thumbnailPath,
        updatedAt: Date.now(),
      };
      await queueStore.put(uploading);

      await photoRepository.uploadObject(
        reservation.originalPath,
        ready.originalBlob,
      );
      if (ready.thumbnailBlob) {
        await photoRepository.uploadObject(
          reservation.thumbnailPath,
          ready.thumbnailBlob,
        );
      }
      await photoRepository.persistFaces(
        reservation.photoId,
        ready.descriptors,
        FACE_MODEL_VERSION,
      );

      const completed: QueueItem = {
        ...uploading,
        state: "completed",
        updatedAt: Date.now(),
      };
      await queueStore.put(completed);
    } catch (caught) {
      const failed: QueueItem = {
        ...updated,
        state: "failed",
        lastError:
          caught instanceof Error ? caught.message : "The photo could not be uploaded.",
        updatedAt: Date.now(),
      };
      await queueStore.put(failed);
    }
  }

  useEffect(() => {
    if (!eventId || !navigator.onLine) return;
    const resume = () => {
      if (!navigator.onLine) return;
      void queueStore.listForEvent(eventId).then(async (queuedItems) => {
        for (const item of queuedItems) {
          if (
            item.state === "queued" ||
            item.state === "ready_to_upload" ||
            item.state === "uploading"
          ) {
            await processItem(item);
          }
        }
        setItems(await queueStore.listForEvent(eventId));
      });
    };
    resume();
    window.addEventListener("online", resume);
    return () => window.removeEventListener("online", resume);
  }, [eventId]);

  async function selectFiles(event: ChangeEvent<HTMLInputElement>) {
    if (!eventId || !user) return;
    setWorking(true);
    setError(null);
    try {
      const nextItems: QueueItem[] = [];
      for (const file of Array.from(event.target.files ?? [])) {
        if (!supportedTypes.includes(file.type)) {
          setError("Some files were skipped because their image type is not supported.");
          continue;
        }
        if (file.size === 0 || file.size > maxFileBytes) {
          setError("Some files were skipped because they were empty or larger than 20 MiB.");
          continue;
        }
        const sha256 = await hashFile(file);
        const existing = await queueStore.findDuplicate(eventId, sha256);
        if (existing) {
          continue;
        }
        const item: QueueItem = {
          id: crypto.randomUUID(),
          eventId,
          uploaderId: user.id,
          fileName: file.name,
          sha256,
          originalBlob: file,
          thumbnailBlob: null,
          processingBlob: null,
          descriptors: [],
          modelVersion: null,
          state: "queued",
          attemptCount: 0,
          lastError: null,
          photoId: null,
          originalPath: null,
          thumbnailPath: null,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        await queueStore.put(item);
        nextItems.push(item);
      }
      const merged = await queueStore.listForEvent(eventId);
      setItems(merged);
      for (const item of nextItems) {
        await processItem(item);
      }
      setItems(await queueStore.listForEvent(eventId));
    } finally {
      setWorking(false);
      event.target.value = "";
    }
  }

  async function retry(id: string) {
    const item = await queueStore.get(id);
    if (item) {
      setWorking(true);
      await processItem(item);
      setItems(await queueStore.listForEvent(eventId ?? ""));
      setWorking(false);
    }
  }

  async function remove(id: string) {
    await queueStore.delete(id);
    setItems(await queueStore.listForEvent(eventId ?? ""));
  }

  return (
    <PageFrame
      title="Upload photos"
      description="Select multiple images. Valid files remain queued if another file has a problem."
    >
      <section className="rounded-xl border border-border bg-surface p-6">
        <label className="block text-sm font-medium" htmlFor="photo-files">
          Select JPEG, PNG or WebP images
        </label>
        <input
          id="photo-files"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={working}
          onChange={(event) => void selectFiles(event)}
          className="mt-3 block w-full text-sm"
        />
        {error ? <p className="mt-3 text-sm text-danger" role="alert">{error}</p> : null}
        {working ? <div className="mt-4"><LoadingState label="Processing photos" /></div> : null}
      </section>

      {items.length === 0 ? (
        <section className="rounded-xl border border-dashed border-border bg-surface p-8 text-center">
          <h2 className="font-semibold">No photos queued</h2>
          <p className="mt-2 text-sm text-text-secondary">Choose photographs to begin.</p>
        </section>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="rounded-xl border border-border bg-surface p-4">
              <h2 className="truncate text-sm font-semibold">{item.fileName}</h2>
              <p className="mt-2 text-xs text-text-secondary">
                {item.descriptors.length} detected face(s)
              </p>
              <p className="mt-1 text-sm font-medium">{item.state.replaceAll("_", " ")}</p>
              {item.lastError ? (
                <p className="mt-2 text-sm text-danger">{item.lastError}</p>
              ) : null}
              <div className="mt-4 flex gap-2">
                {item.state === "failed" ? (
                  <button
                    type="button"
                    onClick={() => void retry(item.id)}
                    className="min-h-11 rounded-md border border-border px-3 text-sm"
                  >
                    Retry
                  </button>
                ) : null}
                {item.state !== "completed" ? (
                  <button
                    type="button"
                    onClick={() => void remove(item.id)}
                    className="min-h-11 rounded-md border border-danger px-3 text-sm text-danger"
                  >
                    Remove
                  </button>
                ) : null}
              </div>
            </article>
          ))}
        </section>
      )}
    </PageFrame>
  );
}
