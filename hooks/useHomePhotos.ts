import { androidMedia } from "@/utils/androidMedia";
import { localized } from "@/constants/language";
import { GalleryPhoto, sanitizeGalleryPhoto } from "@/types/media";
import * as MediaLibrary from "expo-media-library";
import { AppState, DeviceEventEmitter, Linking, Platform } from "react-native";
import { useCallback, useEffect, useRef, useState } from "react";

export interface PhotoCategory {
  id: string;
  title: string;
  count: number;
  photos: GalleryPhoto[];
  icon: string;
  color: string;
}

export interface MonthGroup {
  month: string;
  year: number;
  photos: GalleryPhoto[];
}

export function useHomePreview(enabled: boolean) {
  const request = useRef(0);
  const fullAccess = useRef(false);
  const [issue,setIssue] = useState<"denied"|"blocked"|"error"|null>(null);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState<PhotoCategory[]>([]);
  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener("farz:mediaRemoved", (ids: string[]) => {
      const removed = new Set(ids);
      setPhotos(previous => previous.filter(photo => !removed.has(photo.id)));
      setCategories(previous => previous.map(category => {
        const photos = category.photos.filter(photo => !removed.has(photo.id));
        return {...category, photos, count: photos.length};
      }));
    });
    return () => subscription.remove();
  }, []);
  const loadPhotos = useCallback(async (ask = true) => {
    const token = ++request.current;
    try {
      setLoading(true);
      setIssue(null);
      
      // Request permissions
      let permission = await MediaLibrary.getPermissionsAsync(false, ["photo", "video"]);
      if (request.current !== token) return;
      if (!permission.granted && ask) {
        permission = await MediaLibrary.requestPermissionsAsync(false, ["photo", "video"]);
      }
      if (request.current !== token) return;
      fullAccess.current = permission.granted && permission.accessPrivileges !== "limited";
      if (!permission.granted) {
          setIssue(permission.canAskAgain ? "denied" : "blocked");
          setPhotos([]);
          setCategories([]);
          setLoading(false);
          return;
      }

      // Fetch photos
      const media = Platform.OS === "android" ? await androidMedia().collectionPage("all", null, 96) : await MediaLibrary.getAssetsAsync({
        mediaType: ["photo", "video"],
        first: 96,
        sortBy: MediaLibrary.SortBy.creationTime,
      });

      if (request.current !== token) return;
      const galleryPhotos: GalleryPhoto[] = media.assets
        .map((asset) =>
          sanitizeGalleryPhoto({
            id: asset.id,
            uri: asset.uri,
            width: asset.width,
            height: asset.height,
            creationTime: asset.creationTime,
            modificationTime: asset.modificationTime,
            duration: asset.duration,
            mediaType: asset.mediaType,
            
          })
        )
        .filter((photo): photo is GalleryPhoto => photo !== null);

      setPhotos(galleryPhotos);

      // Organize by category
      const screenshots = galleryPhotos.filter((photo) =>
        photo.uri.includes("screenshot") || photo.uri.includes("Screenshot")
      );

      const recents = galleryPhotos.slice(0, 50);

      const categories: PhotoCategory[] = [
        {
          id: "recents",
          title: localized("أحدث الملفات", "Recent"),
          count: recents.length,
          photos: recents,
          icon: "clock",
          color: "#FFD700",
        },
        {
          id: "screenshots",
          title: localized("لقطات الشاشة", "Screenshots"),
          count: screenshots.length,
          photos: screenshots,
          icon: "camera",
          color: "#FF69B4",
        },
        {
          id: "photos",
          title: localized("الصور", "Photos"),
          count: galleryPhotos.filter(p=>p.mediaType==="photo").length,
          photos: galleryPhotos.filter(p=>p.mediaType==="photo"),
          icon: "image",
          color: "#00FF00",
        },
        {
          id: "videos",
          title: localized("الفيديوهات", "Videos"),
          count: galleryPhotos.filter(p=>p.mediaType==="video").length,
          photos: galleryPhotos.filter(p=>p.mediaType==="video"),
          icon: "play",
          color: "#00BFFF",
        },
      ];

      setCategories(categories);

    } catch (error) {
      if (request.current === token) {
        fullAccess.current = false;
        setPhotos([]);
        setCategories([]);
        setIssue("error");
      }
    } finally {
      if (request.current === token) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) void loadPhotos();
  }, [enabled,loadPhotos]);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const subscription = AppState.addEventListener("change", async status => {
      if (status !== "active") return;
      try {
        const permission = await MediaLibrary.getPermissionsAsync(false, ["photo", "video"]);
        if (!active) return;
        if (!permission.granted || permission.accessPrivileges === "limited" || !fullAccess.current) {
          await loadPhotos(false);
        }
      } catch {
        if (active) void loadPhotos(false);
      }
    });
    return () => { active = false; subscription.remove(); };
  }, [enabled, loadPhotos]);

  // Get photos from this day in history
  const getOnThisDayPhotos = useCallback(() => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentDay = today.getDate();

    return photos.filter((photo) => {
      if (!photo.creationTime) return false;
      const date = new Date(photo.creationTime);
      return date.getMonth() === currentMonth && 
             date.getDate() === currentDay && !photo.duration;
    }).slice(0, 10);
  }, [photos]);

  return {
    photos,
    loading,
    issue,
    recover: issue === "blocked" ? () => Linking.openSettings() : () => loadPhotos(),
    categories,
    getOnThisDayPhotos,
    refresh: () => loadPhotos(),
  };
}
