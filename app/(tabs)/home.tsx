import { useAppearance } from "@/constants/appearance";
import { androidMedia } from "@/utils/androidMedia";
import { readCollection, type CollectionKind } from "@/utils/libraryCollections";
import { Colors } from "@/constants/designSystem";
import { FeatureCard } from "@/components/common/FeatureCard";
import { sampleItems } from "@/utils/sampleItems";
import { language } from "@/constants/language";
import { localized } from "@/constants/language";
import { onThisDay } from "@/utils/calendarMedia";
import { useIsFocused } from "@react-navigation/native";
import { useEffect, useRef, useMemo } from "react";
import { findDuplicatePhotos, type ScanProgress } from "@/utils/duplicatePhotos";
import React, { useState } from "react";
import { ActivityIndicator, Alert, DeviceEventEmitter, Platform, FlatList, Image, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Settings, UserPlus, ChartColumn, ArrowUpLeft } from "lucide-react-native";
import { useHomePhotos } from "@/context/HomePreviewContext";
import type { GalleryPhoto } from "@/types/media";
import { useAppState } from "@/context/AppStateContext";





export default function HomeScreen() {
  const { palette } = useAppearance();
  const heading = { fontFamily: "Thmanyah-Bold", color: palette.text, textAlign:"auto" as const };
  const router = useRouter();
  const { photos, categories, loading, issue, recover, getOnThisDayPhotos } = useHomePhotos();
  const { setSelection, trashQueue, excludedPhotoIds } = useAppState();
  const [randomKind,setRandomKind] = useState<CollectionKind>("all");
  const [notice,setNotice]=useState("");
  const [randomOpen,setRandomOpen] = useState(false);
  const [groups,setGroups] = useState<GalleryPhoto[][]>([]);
  useEffect(() => {
    const subscription = DeviceEventEmitter.addListener("farz:mediaRemoved", (ids: string[]) => {
      const removed = new Set(ids);
      setGroups(previous => previous.map(group => group.filter(photo => !removed.has(photo.id))).filter(group => group.length > 1));
    });
    return () => subscription.remove();
  }, []);
  const [similar,setSimilar] = useState(false);
  const [scanSummary,setScanSummary] = useState("");
  const [scanning, setScanning] = useState(false);
  const scanRequest = useRef<AbortController | null>(null);
  const [progress,setProgress] = useState<ScanProgress | null>(null);
  const focused=useIsFocused();
  useEffect(() => () => { scanRequest.current?.abort(); },[focused]);
  const active=useRef(focused);
  active.current=focused;
  const [finding,setFinding]=useState(false);
  const openingCollection = useRef(false);
  const collectionRequest = useRef(0);
  const randomToken = useRef<string | null>(null);
  function stopNativeRandom() {
    if (randomToken.current) androidMedia().endRandom(randomToken.current);
    randomToken.current = null;
  }
  useEffect(() => () => { collectionRequest.current++; stopNativeRandom(); }, [focused]);
  function closeRandom() {
    stopNativeRandom();
    collectionRequest.current++;
    setRandomOpen(false);
  }
  async function memoriesReview() {
    if (finding) return;
    setFinding(true);
    try {
      const matches=await onThisDay();
      if(active.current) review(localized("في مثل هذا اليوم", "On this day"),matches);
    } catch { if(active.current) Alert.alert(localized("تعذّر تحميل صور هذا اليوم", "Could not load this date")); }
    finally {setFinding(false);}
  }
  async function scan(similarPhotos = false) {
    if (scanRequest.current) return;
    const request = new AbortController();
    scanRequest.current = request;
    const token = Date.now().toString(36) + Math.random().toString(36);
    setNotice("");
    setProgress(null);
    setScanning(true);
    setSimilar(similarPhotos);
    try {
      if (similarPhotos) {
        const native = androidMedia();
        native.beginScan(token);
        const cancel = () => native.endScan(token);
        request.signal.addEventListener("abort",cancel);
        try {
          const result = await native.similarPhotos(token);
          if (request.signal.aborted || !active.current) return;
          const assets = await native.assetsById(result.groups.flat());
          if (request.signal.aborted || !active.current) return;
          const byId = new Map(assets.map(asset => [asset.id,asset]));
          const matches = result.groups.map(ids => ids.flatMap(id => byId.get(id) ?? [])).filter(group => group.length > 1);
          const summary = localized(`الصور: ${result.inspected} · مجموعات متشابهة: ${matches.length} · تعذّرت قراءة: ${result.skipped}`,`Photos: ${result.inspected} · Similar groups: ${matches.length} · Unreadable: ${result.skipped}`);
          setNotice(summary);
          setScanSummary(summary);
          setGroups(matches);
          return;
        } finally { request.signal.removeEventListener("abort",cancel); cancel(); }
      }
      const {groups:found,skipped,total} = await findDuplicatePhotos(token, request.signal,setProgress);
      if (request.signal.aborted || !active.current) return;
      const summary = localized(`الصور: ${total} · المجموعات المتطابقة: ${found.length} · تعذّرت قراءة: ${skipped}`, `Photos: ${total} · Matching groups: ${found.length} · Unreadable: ${skipped}`);
      setNotice(summary);
      setScanSummary(summary);
      setGroups(found);
    } catch {
      if (!request.signal.aborted && active.current) Alert.alert(localized("تعذّر فحص الصور", "Could not scan photos"));
    } finally {
      if (scanRequest.current === request) {
        scanRequest.current = null;
        setScanning(false);
        setProgress(null);
      }
    }
  }
  function cancelScan() {
    scanRequest.current?.abort();
    setNotice(localized("أُلغي الفحص.","Scan cancelled."));
  }
  function review(title: string, items: GalleryPhoto[] | null) {
    setSelection(items);
    router.push({ pathname: "/(tabs)", params: { title } });
  }
  async function openCollection(id: CollectionKind, title: string, limit?: number) {
    if (finding || openingCollection.current) return;
    if (Platform.OS === "android" && !limit && id !== "recents") {
      setSelection(null);
      router.push({pathname:"/(tabs)", params:{collection:id,title}});
      return;
    }
    openingCollection.current = true;
    const request = ++collectionRequest.current;
    setFinding(true);
    try {
      let items: GalleryPhoto[];
      if (limit && Platform.OS === "android") {
        const native = androidMedia();
        const token = Date.now().toString(36) + Math.random().toString(36);
        randomToken.current = token;
        native.beginRandom(token);
        try {
          // For long histories, filter a small first draw locally before copying
          // the exclusion list across the bridge. Retry only when underfilled.
          if (excludedPhotoIds.size > 1000) {
            const draw = await native.randomReview(id, Math.min(500, limit * 2), [], token);
            items = draw.filter(photo => !excludedPhotoIds.has(photo.id)).slice(0, limit);
          } else items = [];
          if (items.length < limit && request === collectionRequest.current) {
            items = await native.randomReview(id, limit, Array.from(excludedPhotoIds), token);
          }
        } finally {
          native.endRandom(token);
          if (randomToken.current === token) randomToken.current = null;
        }
      } else {
        items = await readCollection(id, () => active.current && request === collectionRequest.current, limit);
      }
      if (active.current && request === collectionRequest.current) {
        setRandomOpen(false);
        review(title,items);
      }
    } catch {
      if (active.current && request === collectionRequest.current) {
        setRandomOpen(false);
        Alert.alert(localized("تعذّر فتح المجموعة","Could not open collection"),localized("تحقّق من إذن الوصول إلى الصور والفيديوهات، ثم حاول مجددًا.","Check photo and video access, then try again."));
      }
    } finally { openingCollection.current = false; setFinding(false); }
  }
  async function largest() {
    if (finding) return;
    setFinding(true);
    try {
      const rows = await androidMedia().largest();
      const assets = await androidMedia().assetsById(rows.map(row => row.id));
      const byId = new Map(assets.map(asset => [asset.id,asset]));
      const items = rows.flatMap(row => {
        const asset = byId.get(row.id);
        return asset ? [asset] : [];
      });
      if (active.current) review(localized("أكبر الملفات","Largest files"),items);
    } catch { setNotice(localized("تعذّرت قراءة أحجام الملفات","Could not read file sizes")); }
    finally { setFinding(false); }
  }
  const pendingIds = useMemo(() => new Set(trashQueue.map(photo => photo.id)),[trashQueue]);
  const visibleGroups = useMemo(() => groups.map(group => {
    const retained = group.find(photo => !pendingIds.has(photo.id));
    return {retained,cover:retained ?? group[0],copies:group.filter(photo => photo !== retained)};
  }),[groups,pendingIds]);
  const memories = getOnThisDayPhotos();
  const random=useMemo(()=>sampleItems(photos,1),[photos]);
  const suggested = useMemo(()=>{
    const screenshots = categories.find(category=>category.id==="screenshots")?.photos ?? [];
    const candidates = [...screenshots,...photos];
    const seen = new Set<string>();
    const result: GalleryPhoto[] = [];
    for (const photo of candidates) {
      if (excludedPhotoIds.has(photo.id) || seen.has(photo.id)) continue;
      seen.add(photo.id);
      result.push(photo);
      if (result.length===20) break;
    }
    return result;
  },[categories,photos,excludedPhotoIds]);
  function feature(title:string,caption:string,color:string,images:GalleryPhoto[],action:()=>void) {
    return <FeatureCard title={title} caption={caption} color={color} cover={images[0]?.uri} onPress={action}/>;
  }
  return <SafeAreaView style={{flex:1,backgroundColor:palette.background}}>
    <ScrollView contentContainerStyle={{padding:18,gap:13,paddingBottom:40}}>
      <View style={{flexDirection:"row",alignItems:"center",gap:18}}>
        <Text style={[heading,{flex:1,fontSize:38,textAlign:"auto",alignSelf:"stretch"}]}>{localized("فرز", "Farz")}</Text>
        <Pressable hitSlop={6} style={{minWidth:44,minHeight:44,alignItems:"center",justifyContent:"center"}} accessibilityLabel={localized("الإحصاءات", "Statistics")} onPress={()=>router.push("/(tabs)/stats")}><ChartColumn color={palette.text}/></Pressable>
        <Pressable hitSlop={6} style={{minWidth:44,minHeight:44,alignItems:"center",justifyContent:"center"}} accessibilityLabel={localized("دعوة", "Invite")} onPress={()=>router.push("/(tabs)/invite")}><UserPlus color={palette.text}/></Pressable>
        <Pressable hitSlop={6} style={{minWidth:44,minHeight:44,alignItems:"center",justifyContent:"center"}} accessibilityLabel={localized("الإعدادات", "Settings")} onPress={()=>router.push("/(tabs)/settings")}><Settings color={palette.text}/></Pressable>
      </View>
      {issue && <Pressable accessibilityRole="button" onPress={recover} style={{padding:16,backgroundColor:palette.surface,borderRadius:16}}><Text style={heading}>{issue === "blocked" ? localized("السماح بالوصول إلى الصور من الإعدادات","Allow photo access in Settings") : localized("تعذّر تحميل المكتبة · إعادة المحاولة","Could not load your library · Retry")}</Text></Pressable>}
      {(loading || finding) && <ActivityIndicator color={palette.accent}/>}
      {trashQueue.length>0 ? feature(localized("أكمل التنظيف","Finish your cleanup"),localized(`راجع الملفات المعلّقة: ${trashQueue.length}`,`Pending review: ${trashQueue.length}`),Colors.collection.library,trashQueue,()=>router.push("/(tabs)/trash"))
        : suggested.length>0 && feature(localized("ابدأ فرز صورك","Start your review"),localized(`الملفات المقترحة من المعاينة: ${suggested.length} · لقطات الشاشة أولًا`,`Suggested from preview: ${suggested.length} · Screenshots first`),Colors.collection.library,suggested,()=>review(localized("الجولة المقترحة","Suggested review"),suggested))}
      {feature(localized("في مثل هذا اليوم", "On this day"), new Date().toLocaleDateString(language(),{day:"numeric",month:"long",calendar:"gregory"}), Colors.collection.memories, memories, memoriesReview)}
      {feature(localized("جولة عشوائية", "Random review"),localized("راجع مجموعة من ألبومك", "Review a shuffled selection"), Colors.collection.random,random,()=>setRandomOpen(true))}
      {feature(localized("النسخ المتطابقة", "Duplicate photos"),scanning && !similar ? localized("جارٍ الفحص…", "Scanning…") : localized("ابحث عن الصور المكررة", "Find matching photos"), Colors.collection.duplicates,photos.slice(3),()=>scan())}
      {Platform.OS==="android" && Number(Platform.Version)>=29 && feature(localized("لقطات متشابهة","Similar shots"),localized("ابحث ضمن أحدث ٣٠٠ صورة عن لقطات متقاربة التُقطت خلال دقيقتين","Compare shots taken within two minutes among your latest 300 dated photos"),Colors.collection.calendar,photos.slice(1),()=>scan(true))}
      {scanning && <View style={{flexDirection:"row",alignItems:"center",gap:12,padding:12}}>
        <Text style={[heading,{flex:1}]}>{progress ? localized(`مقارنة الملفات: ${progress.done} / ${progress.candidates}`,`Comparing files: ${progress.done} / ${progress.candidates}`) : localized("قراءة بيانات الصور…","Reading photo metadata…")}</Text>
        <Pressable accessibilityRole="button" onPress={cancelScan} style={{minHeight:48,justifyContent:"center",paddingHorizontal:12}}>
          <Text style={[heading,{color:palette.accent}]}>{localized("إلغاء","Cancel")}</Text>
        </Pressable>
      </View>}
      {Boolean(notice) && <Text accessibilityLiveRegion="polite" style={[heading,{padding:16,backgroundColor:palette.surface,borderRadius:14}]}>{notice}</Text>}
      {feature(localized("أرشيف الأشهر", "Month archive"),localized("اختر شهرًا لبدء الفرز", "Choose a month to review"), Colors.collection.calendar,photos,()=>router.push("/(tabs)/category"))}
      {feature(localized("الألبومات","Albums"),localized("اختر ألبومًا من جهازك","Choose a device album to review"),Colors.collection.library,photos,()=>router.push("../albums"))}
      {Platform.OS==="android" && Number(Platform.Version)>=30 && feature(localized("سلة الجهاز","Device trash"),localized("استعد الملفات قبل انتهاء مهلة النظام","Restore files before Android removes them"),Colors.collection.calendar,[],()=>router.push("../device-trash"))}
      {Platform.OS === "android" && feature(localized("أكبر الملفات","Largest files"),localized("راجع أكبر الملفات حجمًا، حتى ٥٠ ملفًا","Review your 50 largest photos and videos"),Colors.collection.library,photos,largest)}
      <Text style={[heading,{fontSize:24}]}>{localized("المجموعات", "Collections")}</Text>
      <View style={{flexDirection:"row",flexWrap:"wrap",justifyContent:"space-between",rowGap:12}}>
        {categories.map(c=><Pressable key={c.id} onPress={()=>openCollection(c.id as CollectionKind,c.title)} style={{width:"48%",backgroundColor:palette.surface,borderRadius:18,overflow:"hidden"}}>
          {c.photos[0] && <Image source={{uri:c.photos[0].uri}} style={{height:92,width:"100%"}}/>}
          <Text style={[heading,{padding:12}]}>{c.title}</Text>
        </Pressable>)}
      </View>
      {feature(localized("مراجعة الصور", "Photo review"),localized("افتح ألبوم الصور", "Open your library"), Colors.collection.library,photos,()=>review(localized("مراجعة الصور", "Photo review"),null))}
      <View style={{flexDirection:"row",justifyContent:"space-around",padding:16}}>
        <Text onPress={()=>router.push({pathname:"../details",params:{kind:"streak"}})} style={[heading,{flex:1,textAlign:"center",lineHeight:30}]}>{localized("أيام الفرز", "Review streak")}</Text>
      </View>
    </ScrollView>
    <Modal visible={groups.length > 0} animationType="slide" onRequestClose={()=>setGroups([])}>
      <SafeAreaView style={{flex:1,padding:20,gap:12,backgroundColor:palette.background,direction:language()==="ar"?"rtl":"ltr"}}>
        <Pressable accessibilityRole="button" onPress={()=>setGroups([])}><Text style={heading}>{localized("رجوع","Back")}</Text></Pressable>
        <Text accessibilityRole="header" style={[heading,{fontSize:28}]}>{similar ? localized("لقطات متشابهة","Similar shots") : localized("النسخ المتطابقة","Duplicate groups")}</Text>
        <Text style={heading}>{scanSummary}</Text>
        <FlatList data={visibleGroups} keyExtractor={group=>group.cover.id} renderItem={({item})=><View style={{marginBottom:12,padding:16,gap:12,borderRadius:18,backgroundColor:palette.surface}}>
          {similar ? <ScrollView horizontal contentContainerStyle={{gap:8}}>{[item.cover,...item.copies.filter(p=>p.id!==item.cover.id)].map(p=><Image key={p.id} source={{uri:p.uri}} style={{height:112,width:96,borderRadius:12}}/>)}</ScrollView> : <Image source={{uri:item.cover.uri}} style={{height:128,borderRadius:12}}/>}
          <Text style={heading}>{item.retained ? localized("صورة خارج قائمة الحذف","Photo outside the deletion queue") : localized("جميع النسخ في قائمة الحذف","All copies are in the deletion queue")}</Text>
          <Pressable accessibilityRole="button" onPress={()=>{setGroups([]); if (item.retained) review(localized("مراجعة النسخ","Review copies"),item.copies); else router.push("/(tabs)/trash");}}>
            <Text style={[heading,{color:palette.accent}]}>{item.retained ? (similar ? localized("مراجعة اللقطات الأخرى","Review other shots") : localized(`مراجعة النسخ الإضافية (${item.copies.length})`,`Review extra copies (${item.copies.length})`)) : localized("مراجعة قائمة الحذف","Review deletion queue")}</Text>
          </Pressable>
        </View>}/>
      </SafeAreaView>
    </Modal>
    <Modal visible={randomOpen} animationType="slide" transparent onRequestClose={closeRandom}>
      <View style={{flex:1,direction:language()==="ar"?"rtl":"ltr",justifyContent:"flex-end",backgroundColor:"#0009"}}>
        <Pressable accessibilityLabel={localized("إغلاق", "Close")} onPress={closeRandom} style={{flex:1}}/>
        <ScrollView style={{flexGrow:0,maxHeight:"90%",backgroundColor:Colors.sheet.background,borderTopLeftRadius:32,borderTopRightRadius:32}} contentContainerStyle={{padding:24,paddingBottom:42,gap:12}}>
          <Text accessibilityRole="header" style={[heading,{color:"white",alignSelf:"flex-start",fontSize:28}]}>{localized("جولة عشوائية", "Random review")}</Text>
          <Text style={[heading,{color:"white"}]}>{localized("اختر المجموعة، ثم اضغط على عدد الملفات لبدء الفرز","Choose a collection, then tap a size to start")}</Text>
          {[{id:"all",title:localized("الكل", "All"),photos:random},...categories.filter(c=>c.id==="screenshots"||c.id==="videos")].map(group=>
            <Pressable key={group.id} accessibilityRole="radio" accessibilityState={{checked:randomKind===group.id}} onPress={()=>setRandomKind(group.id as CollectionKind)} style={{padding:16,backgroundColor:randomKind===group.id?Colors.collection.library:Colors.sheet.option,borderRadius:16}}>

              <View style={{flexDirection:"row",alignItems:"center",gap:12}}>
                {group.photos[0] && <Image source={{uri:group.photos[0].uri}} style={{width:48,height:48,borderRadius:10}}/>}
                <Text style={[heading,{color:"white",flex:1}]}>{group.title}</Text>
              </View>
            </Pressable>)}
          <View style={{flexDirection:"row",gap:8}}>{[20,100,500].map(value=>
            <Pressable key={value} disabled={finding} accessibilityRole="button" onPress={()=>void openCollection(randomKind,localized("جولة عشوائية","Random review"),value)} style={{flex:1,alignItems:"center",padding:12,backgroundColor:Colors.collection.random,borderRadius:14}}>
              <Text style={[heading,{color:"white"}]}>{value}</Text>
            </Pressable>)}</View>
          {finding && <View accessibilityLiveRegion="polite" style={{flexDirection:"row",alignItems:"center",gap:8}}><ActivityIndicator color="white"/><Text style={[heading,{color:"white"}]}>{localized("جارٍ تجهيز الجولة…","Preparing your review…")}</Text></View>}
        </ScrollView>
      </View>
    </Modal></SafeAreaView>;
}
