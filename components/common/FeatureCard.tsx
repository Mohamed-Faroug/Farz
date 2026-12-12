import { Image } from "expo-image";
import { ArrowUpLeft, ArrowUpRight } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors, Spacing, Typography } from "@/constants/designSystem";
import { useLanguage } from "@/constants/language";

type Props = { title:string; caption:string; color:string; cover?:string; onPress:()=>void };
export function FeatureCard({title,caption,color,cover,onPress}: Props) {
  const arabic=useLanguage()==="ar";
  const Arrow=arabic ? ArrowUpLeft : ArrowUpRight;
  return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed})=>[styles.card,{backgroundColor:color,opacity:pressed?.86:1}]}>
    <View style={styles.copy}>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.caption}>{caption}</Text>
    </View>
    <View style={styles.preview}>
      <View style={styles.back}/>
      {cover ? <Image source={cover} recyclingKey={cover} contentFit="cover" transition={140} style={styles.image}/> : <Arrow color={Colors.neutral.white} size={30}/>}
    </View>
  </Pressable>;
}
const frame={width:76,height:98,borderRadius:Spacing.radius.md};
const styles=StyleSheet.create({
  card:{flexDirection:"row",alignItems:"center",minHeight:150,padding:Spacing.cardPadding,gap:Spacing.lg,borderRadius:Spacing.radius.xl,overflow:"hidden"},
  copy:{flex:1,minWidth:0,gap:Spacing.sm,alignItems:"stretch"},
  title:{fontFamily:Typography.fontFamily.bold,fontSize:25,lineHeight:42,includeFontPadding:true,color:Colors.neutral.white},
  caption:{fontFamily:"Thmanyah-Sans",fontSize:15,lineHeight:27,color:"#EAF0ED"},
  preview:{width:88,height:108,alignItems:"center",justifyContent:"center"},
  back:{...frame,backgroundColor:"#FFFFFF38",position:"absolute",transform:[{rotate:"-10deg"}]},
  image:{...frame,borderWidth:2,borderColor:"#FFFFFF88",transform:[{rotate:"5deg"}]},
});
