import { Bug, Github, Lightbulb, Mail, MessageCircle, MessageSquare } from "lucide-react-native";
import { Alert, Linking, Share, Text, View } from "react-native";
import { DeveloperAction, DeveloperGroup, DeveloperPage, openProfile } from "@/components/common/DeveloperSection";
import { developer } from "@/constants/developer";
import { localized } from "@/constants/language";
import { useAppearance } from "@/constants/appearance";

async function email(subject:string, body:string) {
  const message = subject+"\n\n"+body;
  const to = developer.email;
  const viaWhatsApp = () => void openProfile(developer.whatsapp+"?text="+encodeURIComponent(message));
  const share = () => void Share.share({message}).catch(()=>Alert.alert(localized("تعذّرت مشاركة الرسالة","Could not share message")));
  if (to) {
    try {
      await Linking.openURL("mailto:"+to+"?subject="+encodeURIComponent(subject)+"&body="+encodeURIComponent(body));
      return;
    } catch { /* Offer another installed app below. */ }
  }
  Alert.alert(subject,to ? localized("تعذّر فتح تطبيق البريد. اختر طريقة أخرى.","Could not open your email app. Choose another option.") :
    localized("يمكنك إرسال رسالتك إلى محمد عبر واتساب، أو مشاركتها في تطبيق آخر.","You can reach Mohamed on WhatsApp or share your draft in another app."),[
    {text:localized("إلغاء","Cancel"),style:"cancel"},
    {text:localized("مشاركة","Share"),onPress:share},
    {text:"WhatsApp",onPress:viaWhatsApp},
  ]);
}

export default function Contact() {
  const {palette} = useAppearance();
  const options = [
    {icon:Mail,title:localized("البريد الإلكتروني للدعم","Email support"),body:localized("مرحبًا محمد، أحتاج إلى مساعدة في فرز.\n","Hi Mohamed, I need help with Farz.\n")},
    {icon:Bug,title:localized("الإبلاغ عن مشكلة","Report a bug"),body:localized("خطوات تكرار المشكلة:\n\nما حدث:\n\nما توقّعته:\n","Steps to reproduce:\n\nWhat happened:\n\nWhat I expected:\n")},
    {icon:Lightbulb,title:localized("اقتراح ميزة","Suggest a feature"),body:localized("أقترح إضافة:\n\nستساعدني في:\n","My suggestion:\n\nThis would help me:\n")},
    {icon:MessageSquare,title:localized("ملاحظات عامة","General feedback"),body:localized("رأيي في فرز:\n","My feedback on Farz:\n")},
  ];
  return <DeveloperPage title={localized("تواصل معي","Contact me")}>
    <View style={{padding:20,gap:8,borderRadius:20,backgroundColor:palette.surface}}>
      <Text style={{fontFamily:"Thmanyah-Bold",fontSize:25,color:palette.text}}>{localized("محمد فاروق","Mohamed Faroug")}</Text>
      <DeveloperAction external icon={MessageCircle} label={localized("مراسلة عبر واتساب","Message on WhatsApp")} onPress={()=>void openProfile(developer.whatsapp)}/>
    </View>
    <DeveloperGroup title={localized("كيف يمكنني مساعدتك؟","How can I help?")}>
      {options.map(({icon,title,body})=><DeveloperAction key={title} icon={icon} label={title} onPress={()=>void email(localized("فرز","Farz")+" · "+title,body)}/>)}
    </DeveloperGroup>
    <DeveloperAction external icon={Github} label={localized("مشروع فرز على GitHub","Farz project on GitHub")} onPress={()=>void openProfile(developer.project)}/>
  </DeveloperPage>;
}
