import { useAppState } from "@/context/AppStateContext";
import { androidMedia } from "@/utils/androidMedia";
import { GalleryPhoto } from "@/types/media";
import * as MediaLibrary from "expo-media-library";
import { useCallback, useEffect, useRef, useState } from "react";
import { Platform, DeviceEventEmitter, AppState, type AppStateStatus } from "react-native";

const PAGE_SIZE = 50;
const GRANULAR_PERMISSIONS: MediaLibrary.GranularPermission[] = ["photo"];

type UseGalleryPhotosResult = {
  photos: GalleryPhoto[];
  retiredCount: number;
  totalCount: number;
  hasMore: boolean;
  permission: MediaLibrary.PermissionResponse | null;
  isLoading: boolean;
  isLoadingMore: boolean;
  error: string | null;
  requestPermission: () => Promise<MediaLibrary.PermissionResponse>;
  recheckPermission: () => Promise<MediaLibrary.PermissionResponse | null>;
  loadMore: () => Promise<void>;
  refresh: () => Promise<void>;
};

export function useGalleryPhotos(
  createdAfter?: number,
  createdBefore?: number,
  album?: string,
  loadLibrary = true,
  collection?: string
): UseGalleryPhotosResult {
  const {excludedPhotoIds, lastAction} = useAppState();
  const decisions = useRef({excludedPhotoIds, undoId: lastAction?.photo.id});
  decisions.current = {excludedPhotoIds, undoId: lastAction?.photo.id};
  const retired = useRef(0);
  const loaded = useRef<GalleryPhoto[]>([]);
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [permission, setPermission] =
    useState<MediaLibrary.PermissionResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endCursor = useRef<string | undefined>(undefined);
  const hasNextPage = useRef(true);
  const isFetching = useRef(false);
  const generation = useRef(0);

  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener("farz:mediaRemoved", (ids: string[]) => {
      const removed = new Set(ids);
      loaded.current = loaded.current.filter(photo => !removed.has(photo.id));
      setPhotos(loaded.current);
    });
    return () => subscription.remove();
  }, []);

  const fetchPage = useCallback(
    async (after?: string) => {
      if (isFetching.current) return;
      isFetching.current = true;
      const request = generation.current;

      const isInitialLoad = !after;
      if (isInitialLoad) {
        setIsLoading(true);
        setError(null);
      } else {
        setIsLoadingMore(true);
      }

      try {
        const inMonth = createdAfter !== undefined && createdBefore !== undefined;
        const result = Platform.OS === "android" && inMonth
          ? await androidMedia().calendarPage(createdAfter + 1,createdBefore,false,after ?? null,PAGE_SIZE)
          : Platform.OS === "android" && !album && !inMonth
          ? await androidMedia().collectionPage(collection ?? "photos", after ?? null, PAGE_SIZE)
          : await MediaLibrary.getAssetsAsync({first:PAGE_SIZE,after,album,createdAfter,createdBefore,
              mediaType:inMonth || album ? ["photo","video"] : "photo", sortBy:[[MediaLibrary.SortBy.creationTime,false]]});
        if (request !== generation.current) return;
        const mapped = result.assets;
        if (after && !inMonth) {
          // Keep the undo card while dropping metadata for finished cards.
          const {excludedPhotoIds, undoId} = decisions.current;
          const kept = loaded.current.filter(photo => photo.id === undoId || !excludedPhotoIds.has(photo.id));
          retired.current += loaded.current.length - kept.length;
          loaded.current = [...kept, ...mapped];
        } else {
          loaded.current = after ? [...loaded.current, ...mapped] : mapped;
          if (!after) retired.current = 0;
        }
        setPhotos(loaded.current);
        if (!after) setTotalCount(result.totalCount);
        endCursor.current = result.endCursor;
        hasNextPage.current = result.hasNextPage && Boolean(result.endCursor) && result.endCursor !== after;
      } catch (err) {
        if (request === generation.current) setError(err instanceof Error ? err.message : "Failed to load photos");
      } finally {
        if (request === generation.current) {
          isFetching.current = false;
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [createdAfter, createdBefore, album, collection]
  );

  const checkPermission = useCallback(async () => {
    try {
      const response = await MediaLibrary.getPermissionsAsync(
        false,
        GRANULAR_PERMISSIONS
      );
      setPermission(response);
      return response;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to check permissions";
      setError(message);
      return null;
    }
  }, []);

  const recheckPermission = useCallback(async () => {
    return checkPermission();
  }, [checkPermission]);

  const requestPermission = useCallback(async () => {
    const response = await MediaLibrary.requestPermissionsAsync(
      false,
      GRANULAR_PERMISSIONS
    );
    setPermission(response);
    return response;
  }, []);

  const refresh = useCallback(async () => {
    endCursor.current = undefined;
    hasNextPage.current = true;
    retired.current = 0;
    loaded.current = [];
    setPhotos([]);
    await fetchPage();
  }, [fetchPage]);

  const loadMore = useCallback(async () => {
    if (!hasNextPage.current || !endCursor.current) return;
    await fetchPage(endCursor.current);
  }, [fetchPage]);

  useEffect(() => {
    checkPermission();
  }, [checkPermission]);

  useEffect(() => {
    const subscription = AppState.addEventListener(
      "change",
      (nextState: AppStateStatus) => {
        if (nextState === "active") {
          recheckPermission();
        }
      }
    );

    return () => subscription.remove();
  }, [recheckPermission]);

  useEffect(() => {
    generation.current++;
    isFetching.current = false;
    endCursor.current = undefined;
    hasNextPage.current = true;
    retired.current = 0;
    loaded.current = [];
    setPhotos([]);
    setIsLoadingMore(false);
    if (permission?.granted && loadLibrary) void fetchPage();
    return () => { generation.current++; };
  }, [permission?.granted, fetchPage, loadLibrary]);

  return {
    photos,
    retiredCount: retired.current,
    hasMore: hasNextPage.current,
    totalCount,
    permission,
    isLoading,
    isLoadingMore,
    error,
    requestPermission,
    recheckPermission,
    loadMore,
    refresh,
  };
}
