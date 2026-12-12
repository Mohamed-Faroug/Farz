import type { GalleryPhoto } from "@/types/media";
import { androidMedia } from "./androidMedia";

export type QueueIssue = "changed" | "unavailable";

// Re-read the media index on both preview and confirmation. A preview can go
// stale while Android permissions or the device library are changing.
export async function inspectAndroidQueue(queue: readonly GalleryPhoto[]) {
  const assets = await androidMedia().assetsById(queue.map(item => item.id));
  const byId = new Map(assets.map(asset => [asset.id, asset]));
  const issues = new Map<string, QueueIssue>();
  const videos = new Set(assets.filter(asset=>asset.mediaType==="video").map(asset=>asset.id));
  let bytes = 0;
  for (const item of queue) {
    const current = byId.get(item.id);
    if (!current) {
      issues.set(item.id, "unavailable");
    } else if (current.uri !== item.uri ||
      !item.modificationTime || item.modificationTime !== current.modificationTime ||
      (item.fileSize != null && current.fileSize != null && item.fileSize !== current.fileSize) ||
      (item.mediaType && current.mediaType && item.mediaType !== current.mediaType) ||
      (item.creationTime && current.creationTime !== item.creationTime)) {
      issues.set(item.id, "changed");
    } else {
      bytes += current.fileSize ?? item.fileSize ?? 0;
    }
  }
  return {issues, bytes, videos};
}
