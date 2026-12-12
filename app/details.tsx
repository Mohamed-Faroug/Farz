import { useAppearance } from "@/constants/appearance";
import { Colors } from "@/constants/designSystem";
import { ScreenHeader } from "@/components/common/ScreenHeader";
import { language, localized } from "@/constants/language";
import React from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useAppState } from "@/context/AppStateContext";


export default function Details() {
  const { palette } = useAppearance();
  const font = {fontFamily:"Thmanyah-Sans",color:palette.text,textAlign:"auto" as const};
  const { kind } = useLocalSearchParams<{kind:string}>();
  const { activityDays } = useAppState();
  const router = useRouter();
  const days = [...new Set(activityDays)].sort();
  let current = 0, best = 0, last = 0;
  for (const day of days) {
    const stamp = Date.parse(day) / 86400000;
    current = stamp === last + 1 ? current + 1 : 1;
    best = Math.max(best,current);
    last = stamp;
  }
  const now = new Date();
  if (Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000 - last > 1) current = 0;
  const streak = kind === "streak";
  return <SafeAreaView style={{flex:1,backgroundColor:palette.background}}><ScrollView contentContainerStyle={{padding:24,gap:22}}>
    <ScreenHeader title={streak ? localized("أيام الفرز", "Review streak") : localized("فرز بلس", "Farz Plus")}/>
    <View style={{padding:24,backgroundColor:"#28423F",borderRadius:20,gap:12}}>
      <Text style={[font,{fontSize:26,color:"white"}]}>{streak ? localized(`السلسلة الحالية: ${current}`, `Current streak: ${current}`) : localized("الاشتراكات", "Subscriptions")}</Text>
      <Text style={[font,{color:"white"}]}>{streak ? localized(`أطول سلسلة: ${best}`, `Longest streak: ${best}`) : localized("شراء الخطط غير متاح حاليًا.", "Purchases are currently unavailable.")}</Text>
    </View>
    {streak && <>
      <Text accessibilityRole="header" style={[font,{fontSize:22}]}>{localized("آخر سبعة أيام","Last seven days")}</Text>
      {Array.from({length:7},(_,index)=>{
        const date = new Date(now.getFullYear(),now.getMonth(),now.getDate()-index,12);
        const key = [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
        const active = activityDays.includes(key);
        return <View key={key} style={{flexDirection:"row",alignItems:"center",gap:14}}>
          <Text style={[font,{flex:1}]}>{date.toLocaleDateString(language(),{weekday:"long",day:"numeric",month:"long",calendar:"gregory"})}</Text>
          <Text style={[font,{color:active?palette.accent:palette.textSecondary}]}>{active?localized("تم الفرز","Reviewed"):localized("لا نشاط","No activity")}</Text>
        </View>;
      })}
      <Text accessibilityRole="header" style={[font,{fontSize:22}]}>{localized("إنجازات المواظبة","Streak milestones")}</Text>
      {[3,7,14,30].map(target=><View key={target} style={{padding:16,borderRadius:16,gap:6,backgroundColor:palette.surface}}>
        <Text style={font}>{localized(`فرز يومي لمدة ${target} أيام`,`${target}-day review streak`)}</Text>
        <Text style={[font,{color:palette.accent}]}>{best>=target ? localized("مكتمل","Achieved") : localized(`التقدّم الحالي: ${current} من ${target}`,`Current progress: ${current} of ${target}`)}</Text>
      </View>)}
    </>}
  </ScrollView></SafeAreaView>;
}
