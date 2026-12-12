import type { GalleryPhoto } from "@/types/media";
import { requireNativeModule } from "expo-modules-core";
export type ArchiveMonth = {year:number; month:number; cover?:string; count:number; reviewed:number};
export type TrashedAsset = {id:string; name:string; video:boolean; expires:number};
export const androidMedia = () => requireNativeModule<{
  collectionPage(kind:string, after:string | null, limit:number): Promise<{
    assets: GalleryPhoto[]; totalCount:number; hasNextPage:boolean; endCursor?:string;
  }>;
  beginRandom(token:string):void;
  endRandom(token:string):void;
  randomReview(kind:string, limit:number, excluded:string[], token:string): Promise<GalleryPhoto[]>;
  assetsById(ids:string[]): Promise<GalleryPhoto[]>;
  archive(reviewedIds:string[]): Promise<ArchiveMonth[]>;
  oldestDate(): Promise<number>;
  calendarPage(start: number,end: number,photosOnly: boolean,after: string | null,limit: number): Promise<{
    assets: GalleryPhoto[]; totalCount: number; hasNextPage: boolean; endCursor?: string;
  }>;
  largest(): Promise<{id: string; size: number}[]>;
  share(id: string, video: boolean, uri: string): Promise<void>;
  systemTrash(): Promise<TrashedAsset[]>;
  // null requests permanent deletion. true trashes and false restores.
  changeTrash(photos:string[], videos:string[], trashed:boolean | null): Promise<boolean>;
  beginScan(token: string): void;
  similarPhotos(token: string): Promise<{groups:string[][]; inspected:number; skipped:number}>;
  endScan(token: string): void;
  scanDuplicates(token:string): Promise<{groups:string[][];total:number;skipped:number}>;
  addListener(event:"duplicateProgress", listener:(data:{token:string;done:number;candidates:number})=>void):{remove():void};
}>("FarzMedia");
