import { supabase } from "../lib/supabase-client";
import { ApplicationError } from "../types/application-error";
import type { MatchedPhoto } from "../types/domain";

export const memberRepository = {
  async registerSelfie(
    eventId: string,
    embedding: number[],
    modelVersion: string,
  ) {
    const { error } = await supabase.rpc("register_selfie", {
      p_event_id: eventId,
      p_embedding: `[${embedding.join(",")}]`,
      p_model_version: modelVersion,
    });
    if (error) throw new ApplicationError("unexpected", error.message);
  },

  async deleteSelfie(eventId: string) {
    const { error } = await supabase.rpc("delete_my_face_data", {
      p_event_id: eventId,
    });
    if (error) throw new ApplicationError("unexpected", error.message);
  },

  async getMembership(eventId: string) {
    const { data, error } = await supabase
      .from("members")
      .select("event_id,user_id,model_version,consented_at")
      .eq("event_id", eventId)
      .maybeSingle();
    if (error) throw new ApplicationError("unexpected", error.message);
    return data
      ? {
          eventId: String(data.event_id),
          userId: String(data.user_id),
          modelVersion: data.model_version ? String(data.model_version) : null,
          consentedAt: data.consented_at ? String(data.consented_at) : null,
        }
      : null;
  },

  async getMyPhotos(eventId: string): Promise<MatchedPhoto[]> {
    const { data, error } = await supabase.rpc("get_my_photos", {
      p_event_id: eventId,
    });
    if (error) throw new ApplicationError("unexpected", error.message);
    return (data ?? []).map((row: Record<string, unknown>) => ({
      photoId: String(row.photo_id),
      thumbnailPath: String(row.thumbnail_path),
      originalPath: String(row.original_path),
      bestDistance: Number(row.best_distance),
    }));
  },
};
