import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";
import type { GalleryPhoto } from "@/types/media";
import * as MediaLibrary from "expo-media-library";

const retentionMs = 24 * 60 * 60 * 1000;
const temporaryName = /^farz-(\d{13})-[a-z0-9]+(?:\.[a-z0-9]{1,8})?$/i;

// Clean only temporary copies created by Farz. Share receivers may still be
// reading a recent copy after their chooser has closed.
export async function expireCachedMedia() {
  const directory = FileSystem.cacheDirectory;
  if (!directory || Platform.OS === "web") return;
  const cutoff = Date.now() - retentionMs;
  const names = await FileSystem.readDirectoryAsync(directory);
  for (const name of names) {
    const match = temporaryName.exec(name);
    if (match && Number(match[1]) < cutoff) {
      await FileSystem.deleteAsync(directory + name,{idempotent:true}).catch(() => {});
    }
  }
}

export async function cacheMedia(photo: Pick<GalleryPhoto,"id"|"uri">) {
  const directory = FileSystem.cacheDirectory;
  if (!directory) throw new Error("Local media cache unavailable");
  const asset = await MediaLibrary.getAssetInfoAsync(photo.id);
  const extension = asset.filename.match(/\.[a-z0-9]{1,8}$/i)?.[0] ?? "";
  const target = directory + "farz-" + Date.now() + "-" + Math.random().toString(36).slice(2) + extension;
  const source = Platform.OS === "android" && /^\d+$/.test(photo.id)
    ? "content://media/external/file/" + photo.id
    : asset.localUri ?? photo.uri;
  try {
    await FileSystem.copyAsync({from:source,to:target});
    return target;
  } catch (error) {
    await FileSystem.deleteAsync(target,{idempotent:true}).catch(() => {});
    throw error;
  }
}
