import { useAppearance } from "@/constants/appearance";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useRouter } from "expo-router";
import * as MediaLibrary from "expo-media-library";
import { Folder } from "lucide-react-native";
import { ScreenHeader } from "@/components/common/ScreenHeader";
import { Colors } from "@/constants/designSystem";
import { localized, useLanguage } from "@/constants/language";
import { useAppState } from "@/context/AppStateContext";

export default function Albums() {
  const { palette } = useAppearance();
  
  const locale = useLanguage();
  const router = useRouter();
  const { setSelection } = useAppState();
  const [albums, setAlbums] = useState<MediaLibrary.Album[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const [query, setQuery] = useState("");
  useFocusEffect(useCallback(() => {
    let active = true;
    setStatus("loading");
    MediaLibrary.getAlbumsAsync({ includeSmartAlbums:true }).then(result => {
      if (!active) return;
      setAlbums(result.sort((a,b) => b.assetCount - a.assetCount || a.title.localeCompare(b.title,locale)));
      setStatus("ready");
    }).catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [locale, attempt]));
  const filtered = useMemo(() => albums.filter(album => album.title.toLocaleLowerCase(locale)
    .includes(query.trim().toLocaleLowerCase(locale))), [albums, locale, query]);
  const label = {color:palette.text,fontFamily:"Thmanyah-Sans",fontSize:17};
  return <SafeAreaView style={{flex:1,paddingHorizontal:20,gap:12,backgroundColor:palette.background}}>
    <ScreenHeader title={localized("الألبومات","Albums")}/>
    <TextInput accessibilityLabel={localized("بحث في الألبومات","Search albums")} placeholder={localized("بحث في الألبومات","Search albums")}
      placeholderTextColor={palette.textSecondary} value={query} onChangeText={setQuery}
      style={[label,{padding:14,borderRadius:14,backgroundColor:palette.surface,textAlign:locale==="ar"?"right":"left"}]}/>
    {status==="loading" ? <ActivityIndicator color={palette.accent}/> : status==="error" ?
      <Pressable accessibilityRole="button" onPress={()=>setAttempt(n=>n+1)} style={{paddingVertical:16}}>
        <Text style={label}>{localized("تعذّرت قراءة الألبومات · إعادة المحاولة","Could not read albums · Retry")}</Text>
      </Pressable> : <FlatList data={filtered} keyExtractor={album=>album.id} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{gap:8,paddingBottom:24}}
        ListEmptyComponent={<Text style={label}>{query ? localized("لا توجد نتائج","No matching albums") : localized("لا توجد ألبومات متاحة","No accessible albums")}</Text>}
        renderItem={({item})=><Pressable accessibilityRole="button" onPress={()=>{
          setSelection(null);
          router.push({pathname:"/(tabs)", params:{album:item.id,title:item.title}});
        }} style={{padding:16,borderRadius:16,backgroundColor:palette.surface,flexDirection:"row",alignItems:"center",gap:14}}>
          <Folder color={Colors.review.gold}/><View style={{flex:1}}><Text style={label}>{item.title}</Text></View>
          <Text style={label}>{item.assetCount.toLocaleString(locale)}</Text>
        </Pressable>}/>}
  </SafeAreaView>;
}
