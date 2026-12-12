import { GalleryPhoto } from "@/types/media";

export const APP_STATE_VERSION = 3;
export const APP_STATE_STORAGE_KEY = "@swipeclean/app-state-v3";
export const LEGACY_APP_STATE_STORAGE_KEY = "@swipeclean/app-state-v2";
export const LEGACY_APP_STATE_STORAGE_KEY_V1 = "@swipeclean/app-state-v1";

export const MAX_TRASH_QUEUE_SIZE = 500;

export type PersistedAppState = {
  version: typeof APP_STATE_VERSION;
  keptPhotoIds: string[];
  trashQueue: GalleryPhoto[];
  keptTotal?: number;
  reviewedTotal?: number;
  deletionPending?: string[];
  deletedCount: number;
  freedBytesTotal: number;
  lastAction: { photo: GalleryPhoto; action: "keep" | "trash" } | null;
  activityDays?: string[];
  reviewedPhotoIds: string[];
};

export const DEFAULT_APP_STATE: PersistedAppState = {
  version: APP_STATE_VERSION,
  keptPhotoIds: [],
  trashQueue: [],
  deletedCount: 0,
  freedBytesTotal: 0,
  lastAction: null,
  reviewedPhotoIds: [],
};
