import {
  APP_STATE_STORAGE_KEY,
  APP_STATE_VERSION,
  DEFAULT_APP_STATE,
  LEGACY_APP_STATE_STORAGE_KEY,
  LEGACY_APP_STATE_STORAGE_KEY_V1,
  PersistedAppState,
} from "@/types/appState";
import { GalleryPhoto, isValidGalleryPhoto } from "@/types/media";
import AsyncStorage from "@react-native-async-storage/async-storage";

type LegacyV2PersistedAppState = {
  version?: number;
  keptPhotoIds?: string[];
  trashQueue?: GalleryPhoto[];
  deletedCount?: number;
  freedBytesTotal?: number;
  lastAction?: { photo: GalleryPhoto; action: "keep" | "trash" } | null;
};

type LegacyV1PersistedAppState = {
  version?: number;
  keptPhotoIds?: string[];
  trashQueue?: GalleryPhoto[];
  deletedCount?: number;
  freedBytesTotal?: number;
};

function migrateV2ToV3(raw: LegacyV2PersistedAppState): PersistedAppState {
  const keptPhotoIds = Array.isArray(raw.keptPhotoIds) ? raw.keptPhotoIds : [];
  const trashQueue = Array.isArray(raw.trashQueue) ? raw.trashQueue : [];

  const reviewedPhotoIds = new Set<string>();
  keptPhotoIds.forEach((id) => reviewedPhotoIds.add(id));
  trashQueue.forEach((photo) => reviewedPhotoIds.add(photo.id));
  
  return {
    version: APP_STATE_VERSION,
    keptPhotoIds,
    trashQueue,
    deletedCount:
      typeof raw.deletedCount === "number" ? raw.deletedCount : 0,
    freedBytesTotal:
      typeof raw.freedBytesTotal === "number" ? raw.freedBytesTotal : 0,
    lastAction: raw.lastAction ?? null,
    reviewedPhotoIds: Array.from(reviewedPhotoIds),
  };
}

function migrateV1ToV3(raw: LegacyV1PersistedAppState): PersistedAppState {
  const keptPhotoIds = Array.isArray(raw.keptPhotoIds) ? raw.keptPhotoIds : [];
  const trashQueue = Array.isArray(raw.trashQueue) ? raw.trashQueue : [];

  const reviewedPhotoIds = new Set<string>();
  keptPhotoIds.forEach((id) => reviewedPhotoIds.add(id));
  trashQueue.forEach((photo) => reviewedPhotoIds.add(photo.id));

  return {
    version: APP_STATE_VERSION,
    keptPhotoIds,
    trashQueue,
    deletedCount:
      typeof raw.deletedCount === "number" ? raw.deletedCount : 0,
    freedBytesTotal:
      typeof raw.freedBytesTotal === "number" ? raw.freedBytesTotal : 0,
    lastAction: null,
    reviewedPhotoIds: Array.from(reviewedPhotoIds),
  };
}

function isPersistedAppState(value: unknown): value is PersistedAppState {
  if (!value || typeof value !== "object") return false;

  const state = value as PersistedAppState;
  return (
    state.version === APP_STATE_VERSION &&
    Array.isArray(state.keptPhotoIds) && state.keptPhotoIds.every(id => typeof id === "string") &&
    Array.isArray(state.trashQueue) && state.trashQueue.every(isValidGalleryPhoto) &&
    Array.isArray(state.reviewedPhotoIds) && state.reviewedPhotoIds.every(id => typeof id === "string") &&
    (state.deletionPending === undefined || (Array.isArray(state.deletionPending) && state.deletionPending.every(id => typeof id === "string"))) &&
    (!state.activityDays || (Array.isArray(state.activityDays) && state.activityDays.every(day => typeof day === "string"))) &&
    (!state.lastAction || (isValidGalleryPhoto(state.lastAction.photo) && ["keep", "trash"].includes(state.lastAction.action))) &&
    typeof state.deletedCount === "number" &&
    typeof state.freedBytesTotal === "number"
  );
}

// Keep each value below Android's SQLite cursor-window size. Publish the new
// slot only after every part is durable so a failed save leaves the old slot readable.
const PART_LENGTH = 160_000;
type Parts = {format: "parts"; slot: 0 | 1; count: number};
function isParts(value: unknown): value is Parts {
  const p = value as Partial<Parts> | null;
  return !!p && p.format === "parts" && (p.slot === 0 || p.slot === 1)
    && Number.isSafeInteger(p.count) && Number(p.count) > 0;
}
function partKeys(parts: Parts) {
  return Array.from({length:parts.count}, (_,i) => APP_STATE_STORAGE_KEY + "/" + parts.slot + "/" + i);
}

async function readRawState(key: string): Promise<unknown | null> {
  const raw = await AsyncStorage.getItem(key);
  if (raw === null) return null;
  let parsed: unknown = JSON.parse(raw);
  if (key === APP_STATE_STORAGE_KEY && isParts(parsed)) {
    const parts = await AsyncStorage.multiGet(partKeys(parsed));
    if (parts.some(([,value]) => value === null)) throw new Error("Incomplete saved session");
    parsed = JSON.parse(parts.map(([,value]) => value).join(""));
  }
  if (!parsed || typeof parsed !== "object") throw new Error("Invalid saved session");
  return parsed;
}

export async function loadAppState(): Promise<PersistedAppState> {
  const current = await readRawState(APP_STATE_STORAGE_KEY);
  if (current !== null) {
    if (isPersistedAppState(current)) return current;
    throw new Error("Unrecognized saved session");
  }
  for (const [key, migrate] of [
    [LEGACY_APP_STATE_STORAGE_KEY, migrateV2ToV3],
    [LEGACY_APP_STATE_STORAGE_KEY_V1, migrateV1ToV3],
  ] as const) {
    const legacy = await readRawState(key);
    if (legacy === null) continue;
    const migrated = migrate(legacy as LegacyV2PersistedAppState);
    if (!isPersistedAppState(migrated)) throw new Error("Invalid legacy session");
    await saveAppState(migrated);
    return migrated;
  }
  return DEFAULT_APP_STATE;
}

let pendingWrite = Promise.resolve();
export function saveAppState(state: PersistedAppState): Promise<void> {
  const write = pendingWrite.then(() => writeSnapshot(state));
  pendingWrite = write.catch(() => {});
  return write;
}
async function writeSnapshot(state: PersistedAppState): Promise<void> {
  const payload: PersistedAppState = {
    ...state,
    version: APP_STATE_VERSION,
  };
  const json = JSON.stringify(payload);
  const previous = JSON.parse((await AsyncStorage.getItem(APP_STATE_STORAGE_KEY)) ?? "null");
  if (json.length <= PART_LENGTH) {
    await AsyncStorage.setItem(APP_STATE_STORAGE_KEY,json);
  } else {
    const next: Parts = {format:"parts",slot:isParts(previous) && previous.slot === 0 ? 1 : 0,
      count:Math.ceil(json.length/PART_LENGTH)};
    const entries = partKeys(next).map((key,i): [string,string] =>
      [key,json.slice(i*PART_LENGTH,(i+1)*PART_LENGTH)]);
    await AsyncStorage.multiSet(entries);
    await AsyncStorage.setItem(APP_STATE_STORAGE_KEY,JSON.stringify(next));
  }
  if (isParts(previous)) await AsyncStorage.multiRemove(partKeys(previous)).catch(() => {});

}

export async function clearAppState(): Promise<void> {
  await AsyncStorage.removeItem(APP_STATE_STORAGE_KEY);
  await AsyncStorage.removeItem(LEGACY_APP_STATE_STORAGE_KEY);
  await AsyncStorage.removeItem(LEGACY_APP_STATE_STORAGE_KEY_V1);
}
