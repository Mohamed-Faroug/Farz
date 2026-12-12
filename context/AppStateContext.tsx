import { localized } from "@/constants/language";
import { inspectAndroidQueue } from "@/utils/inspectAndroidQueue";
import { androidMedia } from "@/utils/androidMedia";
import { DeviceEventEmitter, Platform, ActivityIndicator, Pressable, Text, View } from "react-native";
import { Colors, Typography } from "@/constants/designSystem";
import * as FileSystem from "expo-file-system/legacy";
import { loadAppState, saveAppState } from "@/storage/appStateStorage";
import {
  DEFAULT_APP_STATE,
  MAX_TRASH_QUEUE_SIZE,
  PersistedAppState,
} from "@/types/appState";
import { GalleryPhoto } from "@/types/media";
import * as MediaLibrary from "expo-media-library";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type AppStateContextValue = {
  deletionUncertain: boolean;
  activityDays: string[];
  selection: GalleryPhoto[] | null;
  setSelection: (photos: GalleryPhoto[] | null) => void;
  isHydrated: boolean;
  keptPhotoIds: string[];
  trashQueue: GalleryPhoto[];
  deletedCount: number;
  freedBytesTotal: number;
  keptCount: number;
  trashCount: number;
  reviewedCount: number;
  pendingTrashBytes: number;
  excludedPhotoIds: Set<string>;
  lastAction: { photo: GalleryPhoto; action: "keep" | "trash" } | null;
  keepPhoto: (photo: GalleryPhoto) => void;
  trashPhoto: (photo: GalleryPhoto) => void;
  undoTrash: (photoId: string) => void;
  undoLastAction: () => void;
  deleteSelectedTrash: (ids: readonly string[], recoverable?:boolean) => Promise<{ success: true; count: number; bytes:number } | { success: false; cancelled?: boolean; message: string }>;
  resetSession: () => Promise<void>;
};

const AppStateContext = createContext<AppStateContextValue | null>(null);

function recordToday(previous: string[] = []) {
  const date = new Date();
  const day = [date.getFullYear(), String(date.getMonth()+1).padStart(2,"0"), String(date.getDate()).padStart(2,"0")].join("-");
  return previous.includes(day) ? previous : [...previous,day];
}

function sumTrashBytes(trashQueue: GalleryPhoto[]): number {
  return trashQueue.reduce((total, photo) => total + (photo.fileSize ?? 0), 0);
}

function addReviewedPhotoId(
  reviewedPhotoIds: string[],
  photoId: string
): string[] {
  if (reviewedPhotoIds.includes(photoId)) {
    return reviewedPhotoIds;
  }
  return [...reviewedPhotoIds, photoId];
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [selection, setSelection] = useState<GalleryPhoto[] | null>(null);
  const [state, setState] = useState<PersistedAppState>(DEFAULT_APP_STATE);
  const [isHydrated, setIsHydrated] = useState(false);

  const [storageError, setStorageError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const persisted = useRef<PersistedAppState | null>(null);
  const writes = useRef(Promise.resolve());
  const writeRevision = useRef(0);
  const deleting = useRef(false);

  useEffect(() => {
    if (isHydrated) return;
    let active = true;
    loadAppState().then(async loaded => {
      if (Platform.OS === "android" && loaded.deletionPending?.length) {
        const pending = new Set(loaded.deletionPending);
        const submitted = loaded.trashQueue.filter(photo => pending.has(photo.id));
        // Only a still-visible, matching original resolves an interrupted request.
        // Missing rows can also mean permission was revoked or access is limited.
        const inspection = await inspectAndroidQueue(submitted).catch(() => null);
        if (inspection && active) {
          const unresolved = submitted.filter(photo => inspection.issues.has(photo.id)).map(photo => photo.id);
          if (unresolved.length !== pending.size) {
            loaded = {...loaded, deletionPending: unresolved};
            await saveAppState(loaded);
          }
        }
      }
      if (!active) return;
      persisted.current = loaded;
      setState(loaded);
      setIsHydrated(true);
    }).catch(() => { if (active) setStorageError(true); });
    return () => { active = false; };
  }, [attempt, isHydrated]);

  useEffect(() => {
    if (!isHydrated || persisted.current === state) return;
    const revision = ++writeRevision.current;
    writes.current = writes.current.then(async () => {
      if (revision !== writeRevision.current) return;
      await saveAppState(state);
      persisted.current = state;
    }).catch(() => setStorageError(true));
  }, [state, isHydrated, attempt]);

  const updateState = useCallback(
    (updater: (prev: PersistedAppState) => PersistedAppState) => {
      if (!deleting.current) setState((prev) => updater(prev));
    },
    []
  );

  const keepPhoto = useCallback(
    (photo: GalleryPhoto) => {
      updateState((prev) => {
        if (prev.keptPhotoIds.includes(photo.id) || prev.trashQueue.some(item => item.id === photo.id)) return prev;
        return {
          ...prev,
          keptPhotoIds: [...prev.keptPhotoIds, photo.id],
          keptTotal: (prev.keptTotal ?? prev.keptPhotoIds.length) + 1,
          activityDays: recordToday(prev.activityDays),
          reviewedTotal: (prev.reviewedTotal ?? prev.reviewedPhotoIds.length) + Number(!prev.reviewedPhotoIds.includes(photo.id)),
          reviewedPhotoIds: addReviewedPhotoId(prev.reviewedPhotoIds, photo.id),
          lastAction: { photo, action: "keep" },
        };
      });
    },
    [updateState]
  );

  const trashPhoto = useCallback(
    (photo: GalleryPhoto) => {
      updateState((prev) => {
        if (prev.keptPhotoIds.includes(photo.id) || prev.trashQueue.some(item => item.id === photo.id)) return prev;
        if (prev.trashQueue.length >= MAX_TRASH_QUEUE_SIZE) return prev;
        const trashQueue = prev.trashQueue;
        return {
          ...prev,
          trashQueue: [...trashQueue, photo],
          activityDays: recordToday(prev.activityDays),
          reviewedTotal: (prev.reviewedTotal ?? prev.reviewedPhotoIds.length) + Number(!prev.reviewedPhotoIds.includes(photo.id)),
          reviewedPhotoIds: addReviewedPhotoId(prev.reviewedPhotoIds, photo.id),
          lastAction: { photo, action: "trash" },
        };
      });
    },
    [updateState]
  );

  const undoTrash = useCallback(
    (photoId: string) => {
      updateState((prev) => ({
        ...prev,
        trashQueue: prev.trashQueue.filter((photo) => photo.id !== photoId),
        deletionPending: prev.deletionPending?.filter(id => id !== photoId),
        lastAction: prev.lastAction?.photo.id === photoId ? null : prev.lastAction,
      }));
    },
    [updateState]
  );

  const undoLastAction = useCallback(() => {
    updateState((prev) => {
      if (!prev.lastAction) return prev;

      const { photo, action } = prev.lastAction;

      if (action === "keep") {
        // Undo keep: remove from keptPhotoIds
        return {
          ...prev,
          keptTotal: Math.max(0,(prev.keptTotal ?? prev.keptPhotoIds.length) - 1),
          keptPhotoIds: prev.keptPhotoIds.filter((id) => id !== photo.id),
          lastAction: null,
        };
      } else if (action === "trash") {
        // Undo trash: remove from trashQueue
        return {
          ...prev,
          trashQueue: prev.trashQueue.filter((p) => p.id !== photo.id),
          deletionPending: prev.deletionPending?.filter(id => id !== photo.id),
          lastAction: null,
        };
      }

      return prev;
    });
  }, [updateState]);

  // The confirmation dialog can outlive the render that opened it.
  const latestState = useRef(state);
  latestState.current = state;
  const deleteSelectedTrash = useCallback(async (selectedIds: readonly string[], recoverable = false): Promise<
    {success:true; count:number; bytes:number} | {success:false; cancelled?:boolean; message:string}
  > => {
    const snapshot = latestState.current;
    const selection = new Set(selectedIds);
    const trashQueue = snapshot.trashQueue.filter(photo => selection.has(photo.id));
    if (!trashQueue.length || trashQueue.length !== selection.size) {
      return {success:false,message:localized("تغيّرت قائمة الحذف. راجع اختيارك.", "The queue changed. Review your selection.")};
    }
    if (deleting.current) return {success:false,message:localized("الحذف جارٍ","Deletion is in progress")};
    deleting.current = true;
    const ids = trashQueue.map((photo) => photo.id);
    try {
      let bytesFreed = 0;
      let videos = new Set<string>();
      const unavailable = localized("تغيّر أحد الملفات أو لم يعد متاحًا. راجع قائمة الحذف وأذونات الصور.", "An item changed or is unavailable. Review the queue and photo access.");
      if (Platform.OS === "android") {
        const inspection = await inspectAndroidQueue(trashQueue);
        if (inspection.issues.size) return {success:false,message:unavailable};
        bytesFreed = inspection.bytes;
        videos = inspection.videos;
      } else {
        for (const photo of trashQueue) {
          const asset = await MediaLibrary.getAssetInfoAsync(photo.id,{shouldDownloadFromNetwork:false});
          if (asset.uri !== photo.uri || (photo.creationTime && asset.creationTime !== photo.creationTime)) {
            return {success:false,message:unavailable};
          }
          if (photo.fileSize != null) bytesFreed += photo.fileSize;
          else {
            try {
              const info = await FileSystem.getInfoAsync(asset.localUri ?? photo.uri);
              if (info.exists) bytesFreed += info.size;
            } catch { /* Size is optional. */ }
          }
        }
      }
      // Record the exact submission before opening Android's consent dialog.
      await writes.current;
      const checkpoint = {...snapshot, deletionPending:[...new Set([...(snapshot.deletionPending ?? []), ...ids])]};
      await saveAppState(checkpoint);
      persisted.current = checkpoint;
      setState(checkpoint);
      const usesAndroidConsent = Platform.OS === "android" && Number(Platform.Version) >= 30;
      const approved = usesAndroidConsent
        ? await androidMedia().changeTrash(ids.filter(id=>!videos.has(id)), ids.filter(id=>videos.has(id)), recoverable ? true : null)
        : await MediaLibrary.deleteAssetsAsync(ids);
      if (!approved) {
        if (usesAndroidConsent) {
          await saveAppState(snapshot);
          persisted.current = snapshot;
          setState(snapshot);
          return {success:false, cancelled:true, message:localized("أُلغي طلب الحذف", "The cleanup request was cancelled")};
        }
        return {success:false, message:localized("تعذّر إتمام الحذف", "Could not complete deletion")};
      }
      const deletedIds = new Set(ids);
      const completed: PersistedAppState = {
        ...checkpoint,
        deletionPending: checkpoint.deletionPending.filter(id => !deletedIds.has(id)),
        trashQueue: checkpoint.trashQueue.filter(photo => !deletedIds.has(photo.id)),
        lastAction: checkpoint.lastAction && deletedIds.has(checkpoint.lastAction.photo.id) ? null : checkpoint.lastAction,
        deletedCount: checkpoint.deletedCount + (recoverable ? 0 : ids.length),
        freedBytesTotal: checkpoint.freedBytesTotal + (recoverable ? 0 : bytesFreed),
      };
      await saveAppState(completed);
      persisted.current = completed;
      setState(completed);
      setSelection(previous => previous?.filter(photo => !deletedIds.has(photo.id)) ?? null);
      DeviceEventEmitter.emit("farz:mediaRemoved", ids);
      return {success:true,count:deletedIds.size,bytes:bytesFreed};
    } catch {
      return {success:false, message:localized("تعذّر تأكيد الحذف. راجع قائمة الملفات وإذن الوصول إلى الصور.", "Deletion could not be confirmed. Review the pending files and photo access.")};
    } finally {
      deleting.current = false;
    }
  }, []);

  const resetSession = useCallback(async () => {
    if (deleting.current) return;
    await writes.current;
    await saveAppState(DEFAULT_APP_STATE);
    setSelection(null);
    setState(DEFAULT_APP_STATE);
  }, []);

  const excludedPhotoIds = useMemo(() => {
    const ids = new Set<string>();
    state.keptPhotoIds.forEach((id) => ids.add(id));
    state.trashQueue.forEach((photo) => ids.add(photo.id));
    return ids;
  }, [state.keptPhotoIds, state.trashQueue]);

  const keptCount = state.keptTotal ?? state.keptPhotoIds.length;
  const trashCount = state.trashQueue.length;
  const reviewedCount = state.reviewedTotal ?? state.reviewedPhotoIds.length;
  const pendingTrashBytes = sumTrashBytes(state.trashQueue);

  const value = useMemo<AppStateContextValue>(
    () => ({
      deletionUncertain: Boolean(state.deletionPending?.some(id => state.trashQueue.some(photo => photo.id === id))),
      activityDays: state.activityDays ?? [],
      selection,
      setSelection,
      isHydrated,
      keptPhotoIds: state.keptPhotoIds,
      trashQueue: state.trashQueue,
      deletedCount: state.deletedCount,
      freedBytesTotal: state.freedBytesTotal,
      keptCount,
      trashCount,
      reviewedCount,
      pendingTrashBytes,
      excludedPhotoIds,
      lastAction: state.lastAction,
      keepPhoto,
      trashPhoto,
      undoTrash,
      undoLastAction,
      deleteSelectedTrash,
      resetSession,
    }),
    [
      selection,
      setSelection,
      isHydrated,
      state,
      keptCount,
      trashCount,
      reviewedCount,
      pendingTrashBytes,
      excludedPhotoIds,
      state.lastAction,
      keepPhoto,
      trashPhoto,
      undoTrash,
      undoLastAction,
      deleteSelectedTrash,
      resetSession,
    ]
  );

  if (!isHydrated || storageError) {
    return <View style={{flex:1,backgroundColor:Colors.dark.background,alignItems:"center",justifyContent:"center",padding:24,gap:20}}>
      {storageError ? <>
        <Text accessibilityRole="alert" style={{color:Colors.dark.text,fontFamily:Typography.fontFamily.regular,textAlign:"center"}}>{localized("تعذّر الوصول إلى القرارات المحفوظة.", "Your saved decisions could not be read or saved.")}</Text>
        <Pressable accessibilityRole="button" style={{padding:16}} onPress={() => {setStorageError(false);setAttempt(n => n + 1);}}>
          <Text style={{color:Colors.review.mint}}>{localized("إعادة المحاولة","Retry")}</Text>
        </Pressable>
      </> : <ActivityIndicator color={Colors.review.mint}/>}
    </View>;
  }
  return (
    <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>
  );
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error("useAppState must be used within AppStateProvider");
  }
  return context;
}
