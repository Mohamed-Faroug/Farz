import { selectAppearance, useAppearance } from "@/constants/appearance";
import { Colors } from "@/constants/designSystem";
import { ScreenHeader } from "@/components/common/ScreenHeader";
import { localized, selectLanguage, useLanguage } from "@/constants/language";
import { useRouter } from "expo-router";
import { Alert, Linking, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAppState } from "@/context/AppStateContext";
import { formatBytes } from "@/utils/formatBytes";
import { ContactRound } from "lucide-react-native";
import { DeveloperAction } from "@/components/common/DeveloperSection";


export default function SettingsScreen() {
  const { palette, preference } = useAppearance();
  const body = {fontFamily:"Thmanyah-Regular",color:palette.text,textAlign:"auto" as const,fontSize:18};
  const locale=useLanguage();
  const router = useRouter();
  const { deletedCount, freedBytesTotal } = useAppState();
  return <SafeAreaView style={{flex:1,backgroundColor:palette.background}}>
    <ScrollView contentContainerStyle={{padding:24,gap:24}}>
      <ScreenHeader title={localized("الإعدادات", "Settings")}/>
      <View style={{backgroundColor:"#28423F",padding:24,borderRadius:20,gap:8}}>
        <Text style={[body,{color:Colors.review.gold}]}>{localized("حصيلة التنظيف", "Cleanup totals")}</Text>
        <Text style={[body,{fontSize:30,color:"white"}]}>{localized("عدد الملفات المحذوفة", "Files deleted")} · {deletedCount}</Text>
        <Text style={[body,{color:"white"}]}>{formatBytes(freedBytesTotal)} {localized("مساحة مستعادة", "recovered")}</Text>
      </View>
      <Text style={[body,{fontSize:22}]}>{localized("المظهر","Appearance")}</Text>
      <View style={{flexDirection:"row",gap:8}}>
        {(["system","light","dark"] as const).map(choice=><Pressable key={choice} accessibilityRole="button"
          accessibilityState={{selected:choice===preference}}
          onPress={()=>void selectAppearance(choice).catch(()=>Alert.alert(localized("تعذّر حفظ المظهر","Could not save appearance")))}
          style={{flex:1,minHeight:48,justifyContent:"center",borderRadius:15,backgroundColor:choice===preference?Colors.collection.library:palette.surface}}>
          <Text style={[body,{textAlign:"center",color:choice===preference?"white":palette.text}]}>{choice==="system"?localized("النظام","System"):choice==="light"?localized("فاتح","Light"):localized("داكن","Dark")}</Text>
        </Pressable>)}
      </View>
      <Text style={[body,{fontSize:22}]}>{localized("لغة التطبيق","App language")}</Text>
      <View style={{flexDirection:"row",gap:8}}>
        {(["ar","en"] as const).map(code=><Pressable key={code} accessibilityRole="button" accessibilityState={{selected:code===locale}} onPress={()=>void selectLanguage(code).catch(()=>Alert.alert(localized("تعذّر حفظ اللغة. حاول مجددًا.","Could not save the language. Please try again.")))} style={{flex:1,padding:14,borderRadius:15,backgroundColor:code===locale?Colors.collection.random:palette.surface}}>
          <Text style={[body,{textAlign:"center",color:code===locale?"white":palette.text}]}>{code==="ar"?"العربية":"English"}</Text>
        </Pressable>)}
      </View>
      <Pressable onPress={()=>router.push("/(tabs)/stats")}><Text style={body}>{localized("إحصاءات الفرز وإعادة ضبط الجلسة", "Statistics and session reset")}</Text></Pressable>
      <Pressable onPress={()=>router.push("/(tabs)/invite")}><Text style={body}>{localized("دعوة الأصدقاء", "Invite friends")}</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={()=>void Linking.openURL(process.env.EXPO_PUBLIC_FARZ_PRIVACY_URL || "https://mohamed-faroug.github.io/Farz/privacy.html").catch(()=>Alert.alert(localized("تعذّر فتح سياسة الخصوصية","Could not open the privacy policy")))}><Text style={body}>{localized("سياسة الخصوصية","Privacy policy")}</Text></Pressable>
      <DeveloperAction icon={ContactRound} label={localized("عن المطوّر والتواصل","About & contact")} onPress={()=>router.push("/about")}/>
      <Pressable accessibilityRole="button" onPress={()=>void Linking.openSettings().catch(()=>Alert.alert(localized("تعذّر فتح الإعدادات","Could not open settings")))}><Text style={body}>{localized("إدارة إذن الوصول إلى الصور والفيديوهات","Manage photo and video access")}</Text></Pressable>
      <Text style={[body,{fontSize:16}]}>{localized("تُحفظ اختيارات الفرز على جهازك. يمكنك مراجعة الملفات في السلة قبل تأكيد حذفها.", "Review decisions are saved on your device. Check the trash before confirming deletion.")}</Text>
    </ScrollView>
  </SafeAreaView>;
}
