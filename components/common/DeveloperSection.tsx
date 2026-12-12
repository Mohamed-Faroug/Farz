import type { PropsWithChildren } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowUpRight, ArrowUpLeft, type LucideIcon } from "lucide-react-native";
import { useAppearance } from "@/constants/appearance";
import { localized, useLanguage } from "@/constants/language";
import { ScreenHeader } from "./ScreenHeader";

export async function openProfile(url: string) {
  try { await Linking.openURL(url); }
  catch { Alert.alert(localized("تعذّر فتح الرابط","Could not open link"), url); }
}

export function DeveloperPage({ title, children }: PropsWithChildren<{title:string}>) {
  const {palette} = useAppearance();
  const locale = useLanguage();
  return <SafeAreaView style={{flex:1,backgroundColor:palette.background,direction:locale==="ar"?"rtl":"ltr"}}>
    <ScrollView contentContainerStyle={styles.page}>
      <ScreenHeader title={title}/>{children}
    </ScrollView>
  </SafeAreaView>;
}

export function DeveloperAction({icon:Icon,label,onPress,external=false}: {
  icon:LucideIcon; label:string; onPress:()=>void; external?:boolean;
}) {
  const {palette} = useAppearance();
  const Arrow = useLanguage()==="ar" ? ArrowUpLeft : ArrowUpRight;
  return <Pressable accessibilityRole={external?"link":"button"} onPress={onPress}
    style={({pressed})=>[styles.action,{backgroundColor:palette.surface,opacity:pressed?0.75:1}]}>
    <Icon size={21} color={palette.accent}/>
    <Text style={[styles.label,{color:palette.text}]}>{label}</Text>
    <Arrow color={palette.textSecondary} size={17}/>
  </Pressable>;
}

export function DeveloperGroup({title,children}:PropsWithChildren<{title:string}>) {
  const {palette} = useAppearance();
  return <View style={{gap:6}}>
    <Text accessibilityRole="header" style={[styles.section,{color:palette.text}]}>{title}</Text>
    {children}
  </View>;
}
const styles = StyleSheet.create({
  page:{width:"100%",maxWidth:620,alignSelf:"center",padding:20,paddingBottom:32,gap:20},
  section:{fontFamily:"Thmanyah-Bold",fontSize:22,marginBottom:5},
  action:{paddingHorizontal:16,paddingVertical:13,minHeight:54,borderRadius:15,flexDirection:"row",alignItems:"center",gap:12},
  label:{fontFamily:"Thmanyah-Sans",fontSize:17,flex:1},
});
