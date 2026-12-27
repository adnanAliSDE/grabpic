export type AccessMode = "link" | "allowlist";
export type PhotoStatus = "reserved" | "uploading" | "completed" | "failed";

export type EventSummary = {
  id: string;
  hostId: string;
  name: string;
  joinCode: string;
  accessMode: AccessMode;
  createdAt: string;
};

export type EventListItem = Pick<
  EventSummary,
  "id" | "hostId" | "name" | "accessMode" | "createdAt"
>;

export type EventListPage = {
  events: EventListItem[];
  hasMore: boolean;
};

export type Membership = {
  eventId: string;
  userId: string;
  modelVersion: string | null;
  consentedAt: string | null;
};

export type QueueState =
  | "queued"
  | "processing"
  | "ready_to_upload"
  | "uploading"
  | "completed"
  | "duplicate"
  | "failed";

export type QueueItem = {
  id: string;
  eventId: string;
  uploaderId: string;
  fileName: string;
  sha256: string;
  originalBlob: Blob;
  thumbnailBlob: Blob | null;
  processingBlob: Blob | null;
  descriptors: number[][];
  modelVersion: string | null;
  state: QueueState;
  attemptCount: number;
  lastError: string | null;
  photoId: string | null;
  originalPath: string | null;
  thumbnailPath: string | null;
  createdAt: number;
  updatedAt: number;
};

export type MatchedPhoto = {
  photoId: string;
  thumbnailPath: string;
  originalPath: string;
  bestDistance: number;
};
