import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Platform, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect } from "expo-router";
import { androidMedia, type TrashedAsset } from "@/utils/androidMedia";
import { localized, useLanguage } from "@/constants/language";
import { useAppearance } from "@/constants/appearance";
import { ScreenHeader } from "@/components/common/ScreenHeader";

export default function DeviceTrash() {
  const {palette} = useAppearance();
  const locale = useLanguage();
  const [items,setItems] = useState<TrashedAsset[]>([]);
  const [status,setStatus] = useState<"loading"|"ready"|"error">("loading");
  const [revision,setRevision] = useState(0);
  const [busy,setBusy] = useState(false);
  const inFlight = useRef(false);
  const supported = Platform.OS==="android" && Number(Platform.Version)>=30;
  useFocusEffect(useCallback(()=>{
    if (!supported) return;
    let active = true;
    setStatus("loading");
    androidMedia().systemTrash().then(rows=>{
      if (active) { setItems(rows); setStatus("ready"); }
    }).catch(()=>{ if (active) setStatus("error"); });
    return ()=>{ active=false; };
  },[revision,supported]));
  async function restore(item:TrashedAsset) {
    if (inFlight.current) return;
    inFlight.current=true;
    setBusy(true);
    try {
      const available = await androidMedia().systemTrash();
      if (!available.some(current => current.id === item.id && current.name === item.name &&
        current.video === item.video && current.expires === item.expires)) {
        setRevision(n => n + 1);
        Alert.alert(localized("تغيّر الملف. راجع سلة الجهاز.", "This item changed. Review device trash again."));
        return;
      }
      const ids=[item.id];
      if (await androidMedia().changeTrash(item.video?[]:ids,item.video?ids:[],false)) setRevision(n=>n+1);
    } catch { Alert.alert(localized("تعذّرت استعادة الملف","Could not restore this file")); }
    finally { inFlight.current=false; setBusy(false); }
  }
  const text = {fontFamily:"Thmanyah-Sans",color:palette.text,fontSize:16};
  return <SafeAreaView style={{flex:1,backgroundColor:palette.background,paddingHorizontal:20,gap:12}}>
    <ScreenHeader title={localized("سلة الجهاز","Device trash")}/>
    {!supported ? <Text style={text}>{localized("تتطلب الميزة أندرويد ١١ أو أحدث","Requires Android 11 or later")}</Text>
    : status==="loading" ? <ActivityIndicator color={palette.accent}/> : status==="error" ?
      <Pressable onPress={()=>setRevision(n=>n+1)} style={{paddingVertical:16}}><Text style={text}>{localized("تعذّرت قراءة سلة الجهاز · إعادة المحاولة","Could not read device trash · Retry")}</Text></Pressable>
    : <FlatList data={items} keyExtractor={item=>item.id} contentContainerStyle={{gap:10,paddingBottom:24}}
      ListEmptyComponent={<Text style={text}>{localized("لا توجد ملفات متاحة للاستعادة","No files available to restore")}</Text>}
      renderItem={({item})=><View style={{padding:16,backgroundColor:palette.surface,borderRadius:16,gap:6}}>
        <Text style={text}>{item.name}</Text>
        {item.expires>0 && <Text style={[text,{color:palette.textSecondary}]}>{localized("تنتهي المهلة في ","Expires ")+new Date(item.expires).toLocaleDateString(locale,{calendar:"gregory"})}</Text>}
        <Pressable accessibilityRole="button" disabled={busy} onPress={()=>void restore(item)} style={{minHeight:48,justifyContent:"center"}}>
          <Text style={[text,{color:palette.accent}]}>{localized("استعادة","Restore")}</Text>
        </Pressable>
      </View>}/>}
  </SafeAreaView>;
}
