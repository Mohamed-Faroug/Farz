export type GalleryPhoto = {
  id: string;
  uri: string;
  fileSize?: number;
  width?: number;
  height?: number;
  creationTime?: number;
  displayTime?: number;
  mediaType?: string;
  modificationTime?: number;
  duration?: number;
};

export type SwipeAction = "keep" | "trash";

export function isValidGalleryPhoto(value: unknown): value is GalleryPhoto {
  if (!value || typeof value !== "object") return false;

  const photo = value as GalleryPhoto;
  return (
    typeof photo.id === "string" &&
    photo.id.trim() !== "" &&
    typeof photo.uri === "string" &&
    photo.uri.trim() !== ""
  );
}

export function sanitizeGalleryPhoto(photo: Partial<GalleryPhoto>): GalleryPhoto | null {
  if (!photo.id || typeof photo.id !== "string" || photo.id.trim() === "") {
    return null;
  }
  if (!photo.uri || typeof photo.uri !== "string" || photo.uri.trim() === "") {
    return null;
  }

  return {
    id: photo.id.trim(),
    uri: photo.uri.trim(),
    mediaType: typeof photo.mediaType === "string" ? photo.mediaType : undefined,
    displayTime: typeof photo.displayTime === "number" && photo.displayTime > 0 ? photo.displayTime : undefined,
    fileSize: typeof photo.fileSize === "number" && photo.fileSize >= 0 ? photo.fileSize : undefined,
    width: typeof photo.width === "number" && photo.width > 0 ? photo.width : undefined,
    height: typeof photo.height === "number" && photo.height > 0 ? photo.height : undefined,
    creationTime: typeof photo.creationTime === "number" && photo.creationTime > 0 ? photo.creationTime : undefined,
    modificationTime: typeof photo.modificationTime === "number" && photo.modificationTime > 0 ? photo.modificationTime : undefined,
    duration: typeof photo.duration === "number" && photo.duration >= 0 ? photo.duration : undefined,
  };
}
