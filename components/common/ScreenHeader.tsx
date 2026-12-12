import { themedStyles, useAppearance } from "@/constants/appearance";
import { useRouter } from "expo-router";
import { ArrowLeft, ArrowRight } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors, Spacing, Typography } from "@/constants/designSystem";
import { localized, useLanguage } from "@/constants/language";

export function ScreenHeader({ title }: { title:string }) {
  const styles = useStyles();
  const { palette } = useAppearance();
  const router=useRouter();
  const Arrow=useLanguage()==="ar" ? ArrowRight : ArrowLeft;
  return <View style={styles.header}>
    <Pressable accessibilityRole="button" accessibilityLabel={localized("رجوع","Back")} style={({pressed})=>[styles.back,{opacity:pressed?.7:1}]} onPress={()=>router.canGoBack()?router.back():router.replace("/(tabs)/home")}>
      <Arrow size={22} color={palette.text}/>
    </Pressable>
    <Text accessibilityRole="header" style={styles.title}>{title}</Text>
  </View>;
}
const useStyles = themedStyles(palette => StyleSheet.create({
  header:{flexDirection:"row",alignItems:"center",gap:Spacing.md,paddingVertical:Spacing.sm},
  back:{width:44,height:44,alignItems:"center",justifyContent:"center",backgroundColor:palette.surface,borderRadius:22},
  title:{flex:1,lineHeight:48,fontFamily:Typography.fontFamily.bold,fontSize:28,color:palette.text},
}));
