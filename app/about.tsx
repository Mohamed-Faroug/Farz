import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { X, MessageCircle, Facebook, Github, Linkedin, Mail, Youtube } from "lucide-react-native";
import { StyleSheet, Text, View } from "react-native";
import { DeveloperAction, DeveloperGroup, DeveloperPage, openProfile } from "@/components/common/DeveloperSection";
import { developer } from "@/constants/developer";
import { useAppearance } from "@/constants/appearance";
import { localized } from "@/constants/language";

export default function About() {
  const {palette} = useAppearance();
  const router = useRouter();
  const profiles = [
    {icon:MessageCircle,label:localized("واتساب","WhatsApp"),url:developer.whatsapp},
    {icon:Github,label:"GitHub",url:developer.github},
    {icon:Linkedin,label:localized("لينكدإن","LinkedIn"),url:developer.linkedin},
    {icon:Youtube,label:localized("يوتيوب","YouTube"),url:developer.youtube},
    {icon:X,label:localized("إكس (تويتر)","X (Twitter)"),url:developer.twitter},
    {icon:Facebook,label:localized("فيسبوك","Facebook"),url:developer.facebook},
  ];
  return <DeveloperPage title={localized("عن فرز ومطوّره","About Farz and its developer")}>
    <View style={styles.hero}>
      <Image source={require("../assets/images/mohamed-faroug.jpg")} contentFit="cover" accessible={false} style={styles.portrait}/>
      <View style={styles.signature}>
        <Text accessibilityRole="header" style={styles.name}>{localized("محمد فاروق","Mohamed Faroug")}</Text>
        <Text style={styles.role}>{localized("مطوّر برمجيات ومهندس بنية تحتية لتقنية المعلومات","Software Developer & IT Infrastructure Engineer")}</Text>
      </View>
    </View>
    <Text style={[styles.intro,{color:palette.text}]}>
      {localized("طوّرتُ «فرز» بصورة مستقلة لتسهيل مراجعة الصور والفيديوهات. اختر شهرًا أو ابدأ جولة عشوائية، ثم اسحب للاحتفاظ بالملف أو لإضافته إلى قائمة تراجعها قبل تأكيد الحذف.","I built Farz independently to help you review your photos and videos. Pick a month or start a random review, then swipe to keep a file or queue it for confirmation.")}
    </Text>
    <DeveloperAction icon={Mail} label={localized("تواصل معي","Contact me")} onPress={()=>router.push("/contact")}/>
    <DeveloperGroup title={localized("حساباتي","Find me online")}>
      {profiles.map(({icon,label,url})=><DeveloperAction key={url} icon={icon} label={label} external onPress={()=>void openProfile(url)}/>)}
    </DeveloperGroup>
  </DeveloperPage>;
}
const styles = StyleSheet.create({
  hero:{paddingTop:24,alignItems:"center",borderRadius:24,backgroundColor:"#193F35",overflow:"hidden"},
  portrait:{width:144,height:144,borderRadius:72},
  signature:{padding:20,gap:6,alignItems:"center"},
  name:{fontFamily:"Thmanyah-Bold",fontSize:33,color:"#F8F4E8"},
  role:{fontFamily:"Thmanyah-Sans",fontSize:17,lineHeight:30,textAlign:"center",color:"#DBECD9"},
  intro:{fontFamily:"Thmanyah-Regular",fontSize:21,lineHeight:36},
});
