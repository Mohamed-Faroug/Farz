import { Platform } from "react-native";
import { androidMedia } from "./androidMedia";
import * as MediaLibrary from "expo-media-library";
import type { GalleryPhoto } from "@/types/media";

export async function oldestYear() {
  if (Platform.OS === "android") return new Date(await androidMedia().oldestDate()).getFullYear();
  const first = await MediaLibrary.getAssetsAsync({first:1,mediaType:["photo","video"],createdAfter:0,sortBy:[[MediaLibrary.SortBy.creationTime,true]]});
  return new Date(first.assets[0]?.creationTime || Date.now()).getFullYear();
}

function options(start:Date,end:Date,photosOnly:boolean):MediaLibrary.AssetsOptions {
  return {createdAfter:start.getTime()-1,createdBefore:end.getTime(),mediaType:photosOnly ? "photo" : ["photo","video"],sortBy:[[MediaLibrary.SortBy.creationTime,false]]};
}

export async function monthPreview(year:number,month:number) {
  if (Platform.OS === "android") {
    const page = await androidMedia().calendarPage(+new Date(year,month,1),+new Date(year,month+1,1),false,null,1);
    return {month,count:page.totalCount,cover:page.assets[0]?.uri};
  }
  const page=await MediaLibrary.getAssetsAsync({...options(new Date(year,month,1),new Date(year,month+1,1),false),first:1});
  return {month,count:page.totalCount,cover:page.assets[0]?.uri};
}

export async function readPeriod(start:Date,end:Date,photosOnly:boolean) {
  const items:GalleryPhoto[]=[];
  let after:string|undefined;
  for (;;) {
    const page = Platform.OS === "android" ? await androidMedia().calendarPage(+start,+end,photosOnly,after ?? null,250) : await MediaLibrary.getAssetsAsync({...options(start,end,photosOnly),first:250,after});
    items.push(...page.assets);
    if (!page.hasNextPage || page.endCursor===after) return items;
    after=page.endCursor;
  }
}

export async function onThisDay(today=new Date()) {
  const first=await oldestYear();
  const items:GalleryPhoto[]=[];
  for (let year=today.getFullYear();year>=first;year--) {
    const start=new Date(year,today.getMonth(),today.getDate());
    if (start.getMonth()!==today.getMonth()) continue;
    items.push(...await readPeriod(start,new Date(year,start.getMonth(),start.getDate()+1),true));
  }
  return items;
}
