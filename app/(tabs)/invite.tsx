import { Colors } from "@/constants/designSystem";
import { useAppearance } from "@/constants/appearance";
import { ScreenHeader } from "@/components/common/ScreenHeader";
import { localized } from "@/constants/language";
import { Alert, Share, Pressable, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Users } from "lucide-react-native";

export default function InviteScreen() {
  const {palette} = useAppearance();
  return <SafeAreaView style={{flex:1,padding:28,gap:24,backgroundColor:palette.background}}>
    <ScreenHeader title={localized("دعوة الأصدقاء","Invite friends")}/>
    <Users color={Colors.review.gold} size={54}/>
    <Text style={{color:palette.text,fontFamily:"Thmanyah-Bold",fontSize:38,textAlign:"auto"}}>{localized("ادعُ أصدقاءك إلى فرز", "Invite friends to Farz")}</Text>
    <Pressable accessibilityRole="button" style={{backgroundColor:Colors.review.gold,borderRadius:16,padding:16}} onPress={()=>void Share.share({message:localized("أستخدم فرز لمراجعة الصور وتنظيم الألبوم. جرّبه معي!", "I use Farz to review and organize my photos. Try it with me!")}).catch(()=>Alert.alert(localized("تعذّرت مشاركة الدعوة","Could not share the invitation")))}>
      <Text style={{fontFamily:"Thmanyah-Bold",textAlign:"center",color:"#193F35"}}>{localized("مشاركة الدعوة", "Share invitation")}</Text>
    </Pressable>
  </SafeAreaView>;
}
