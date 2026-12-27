import { supabase } from "../lib/supabase-client";
import { ApplicationError } from "../types/application-error";

export const photoRepository = {
  async reserve(eventId: string, sha256: string) {
    const { data, error } = await supabase.rpc("reserve_photo", {
      p_event_id: eventId,
      p_sha256: sha256,
    });
    if (error) throw new ApplicationError("unexpected", error.message);
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) throw new ApplicationError("unexpected", "Photo reservation failed.");
    return {
      photoId: String(row.photo_id),
      originalPath: String(row.original_path),
      thumbnailPath: String(row.thumbnail_path),
      status: String(row.upload_status),
    };
  },

  async persistFaces(
    photoId: string,
    faces: number[][],
    modelVersion: string,
  ) {
    const { error } = await supabase.rpc("persist_photo_faces", {
      p_photo_id: photoId,
      p_faces: faces,
      p_model_version: modelVersion,
    });
    if (error) throw new ApplicationError("unexpected", error.message);
  },

  async uploadObject(path: string, blob: Blob) {
    const { error } = await supabase.storage
      .from("event-photos")
      .upload(path, blob, { upsert: true, contentType: blob.type });
    if (error) throw new ApplicationError("network", error.message);
  },

  async signedUrl(path: string) {
    const { data, error } = await supabase.storage
      .from("event-photos")
      .createSignedUrl(path, 300);
    if (error || !data?.signedUrl) {
      throw new ApplicationError("network", error?.message ?? "Could not create photo URL.");
    }
    return data.signedUrl;
  },

  async deleteEventStorage(prefix: string) {
    const { data, error } = await supabase.storage
      .from("event-photos")
      .list(prefix);
    if (error) throw new ApplicationError("network", error.message);
    const names = (data ?? []).map((item) => `${prefix}/${item.name}`);
    if (names.length > 0) {
      await supabase.storage.from("event-photos").remove(names);
    }
  },
};
