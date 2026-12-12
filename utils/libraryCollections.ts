import * as MediaLibrary from "expo-media-library";
import type { GalleryPhoto } from "@/types/media";

export type CollectionKind = "all" | "photos" | "videos" | "screenshots" | "recents";
const screenshotName = /screenshot|screen[_ -]?shot|لقط[ةات]+[_ -]*(?:ال)?شاش/i;

export async function readCollection(
  kind: CollectionKind,
  active: () => boolean,
  sampleSize?: number,
) {
  const items: GalleryPhoto[] = [];
  const mediaType: MediaLibrary.MediaTypeValue[] = kind === "videos" ? ["video"]
    : kind === "photos" || kind === "screenshots" ? ["photo"] : ["photo","video"];
  let seen = 0;
  let after: string | undefined;
  do {
    const page: MediaLibrary.PagedInfo<MediaLibrary.Asset> = await MediaLibrary.getAssetsAsync({
      first: kind === "recents" ? 50 : 500, after, mediaType,
      sortBy: [[MediaLibrary.SortBy.creationTime,false]],
    });
    if (!active()) return [];
    for (const asset of page.assets) {
      if (kind === "screenshots" && !screenshotName.test(asset.filename + " " + asset.uri)) continue;
      seen++;
      if (sampleSize === undefined || items.length < sampleSize) items.push(asset);
      else {
        const index = Math.floor(Math.random() * seen);
        if (index < sampleSize) items[index] = asset;
      }
    }
    if (kind === "recents" || !page.hasNextPage || !page.endCursor || page.endCursor === after) break;
    after = page.endCursor;
  } while (active());
  if (sampleSize !== undefined) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i],items[j]] = [items[j],items[i]];
    }
  }
  return items;
}
