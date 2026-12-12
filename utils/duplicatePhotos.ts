import * as FileSystem from "expo-file-system/legacy";
import { Platform } from "react-native";
import { androidMedia } from "./androidMedia";
import { cacheMedia } from "./cacheMedia";
import { readCollection } from "./libraryCollections";
import type { GalleryPhoto } from "@/types/media";

export type ScanProgress = {done:number; candidates:number};
type Member = {id:string; size:number};

export async function findDuplicatePhotos(
  token:string, signal:AbortSignal, progress:(value:ScanProgress)=>void,
) {
  const check = () => { if (signal.aborted) throw new Error("Scan cancelled"); };
  const native = Platform.OS === "android" ? androidMedia() : undefined;
  const cancel = () => native?.endScan(token);
  const matches = new Map<string,Member[]>();
  let skipped = 0;
  let total = 0;
  check();
  native?.beginScan(token);
  signal.addEventListener("abort",cancel);
  try {
    let ids:string[];
    const source = new Map<string, GalleryPhoto>();
    if (native) {
      const subscription = native.addListener("duplicateProgress", event => {
        if (event.token === token && !signal.aborted) progress(event);
      });
      try {
        const result = await native.scanDuplicates(token);
        const groups: GalleryPhoto[][] = [];
        let missing = 0;
        const ids = result.groups.flat();
        for (let i = 0; i < ids.length; i += 256) {
          check();
          const assets = await native.assetsById(ids.slice(i, i + 256));
          for (const asset of assets) source.set(asset.id, asset);
        }
        for (const members of result.groups) {
          const group = members.flatMap(id => source.get(id) ?? []);
          missing += members.length - group.length;
          if (group.length > 1) groups.push(group);
        }
        check();
        return {groups, total:result.total, skipped:result.skipped + missing};
      } finally { subscription.remove(); }
    } else {
      const photos = await readCollection("photos",() => !signal.aborted);
      total = photos.length;
      const dimensions = new Map<string,string[]>();
      for (const photo of photos) {
        source.set(photo.id,photo);
        const key = photo.width + "x" + photo.height;
        const group = dimensions.get(key) ?? [];
        group.push(photo.id);
        dimensions.set(key,group);
      }
      ids = Array.from(dimensions.values()).filter(group=>group.length>1).flat();
    }
    check();
    progress({done:0,candidates:ids.length});
    let lastUpdate = Date.now();
    for (const [index,id] of ids.entries()) {
      check();
      let temporary:string | undefined;
      try {
        let hash:string;
        let size:number;
        temporary = await cacheMedia(source.get(id)!);
        const info = await FileSystem.getInfoAsync(temporary,{md5:true});
        if (!info.exists || !info.md5) throw new Error("Unreadable photo");
        hash = info.md5;
        size = info.size;
        const key = size + "/" + hash;
        const group = matches.get(key) ?? [];
        group.push({id,size});
        matches.set(key,group);
      } catch {
        check();
        skipped++;
      } finally {
        if (temporary) await FileSystem.deleteAsync(temporary,{idempotent:true}).catch(()=>{});
      }
      if (Date.now()-lastUpdate >= 250 || index === ids.length-1) {
        check();
        progress({done:index+1,candidates:ids.length});
        lastUpdate = Date.now();
      }
    }
    const groups:GalleryPhoto[][] = [];
    for (const members of matches.values()) {
      if (members.length < 2) continue;
      const group:GalleryPhoto[] = [];
      check();
      for (const member of members) {
        const photo = source.get(member.id);
        if (photo) group.push({...photo,fileSize:member.size});
        else skipped++;
      }
      if (group.length > 1) groups.push(group);
    }
    check();
    return {groups,skipped,total};
  } finally {
    signal.removeEventListener("abort",cancel);
    cancel();
  }
}
