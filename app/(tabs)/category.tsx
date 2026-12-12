import { themedStyles, useAppearance } from "@/constants/appearance";
import { ScreenHeader } from "@/components/common/ScreenHeader";
import { Colors, Spacing, Typography } from "@/constants/designSystem";
import { localized, useLanguage } from "@/constants/language";
import { useAppState } from "@/context/AppStateContext";
import { androidMedia, type ArchiveMonth } from "@/utils/androidMedia";
import { monthPreview, oldestYear } from "@/utils/calendarMedia";
import { useIsFocused } from "@react-navigation/native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Month = Omit<ArchiveMonth,"reviewed"> & {reviewed?:number};

export default function CalendarScreen() {
  const styles = useStyles();
  const { palette } = useAppearance();
  const locale = useLanguage();
  const router = useRouter();
  const focused = useIsFocused();
  const {setSelection, excludedPhotoIds} = useAppState();
  const current = new Date().getFullYear();
  const [year,setYear] = useState(current);
  const [first,setFirst] = useState(current);
  const [data,setData] = useState<Month[]>([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState(false);
  const [retry,setRetry] = useState(0);
  const {width,fontScale} = useWindowDimensions();
  const columns = width / fontScale < 340 ? 2 : 3;
  const fallbackYear = Platform.OS === "android" ? undefined : year;

  useEffect(() => {
    if (!focused) return;
    let active = true;
    setLoading(true);
    setError(false);
    async function refresh() {
      if (fallbackYear === undefined) {
        const archive = await androidMedia().archive(Array.from(excludedPhotoIds));
        if (active) {
          setFirst(archive.reduce((min, item) => Math.min(item.year,min),current));
          setData(archive);
        }
      } else {
        const [minimum,months] = await Promise.all([oldestYear(),Promise.all(
          Array.from({length:12},(_,month) => monthPreview(fallbackYear,month))
        )]);
        if (active) {
          setFirst(minimum);
          setData(months.map(item => ({...item,year:fallbackYear})));
        }
      }
    }
    refresh().catch(() => {if (active) setError(true);}).finally(() => {if (active) setLoading(false);});
    return () => {active = false;};
  }, [fallbackYear, focused, excludedPhotoIds, retry, current]);

  const months = Array.from({length:12},(_,month): Month =>
    data.find(item => item.year === year && item.month === month) ?? {year,month,count:0});
  const number = new Intl.NumberFormat(locale);
  const monthName = new Intl.DateTimeFormat(locale,{month:"long",calendar:"gregory"});

  function open(item: Month, name: string) {
    setSelection(null);
    const params = {title:name+" "+year.toLocaleString(locale,{useGrouping:false}), year:String(year), month:String(item.month)};
    router.push({pathname:"/(tabs)",params:item.reviewed === undefined ? params : {...params,reviewedAtOpen:String(item.reviewed)}});
  }

  return <SafeAreaView style={styles.screen}>
    <ScreenHeader title={localized("أرشيف الشهور","Month archive")}/>
    <View style={styles.yearRow}>
      <Pressable accessibilityRole="button" disabled={year <= first} style={styles.yearButton} onPress={()=>setYear(year-1)}>
        <Text style={[styles.label,year <= first && styles.disabled]}>{localized("السنة السابقة","Previous year")}</Text>
      </Pressable>
      <Text style={styles.year}>{year.toLocaleString(locale,{useGrouping:false})}</Text>
      <Pressable accessibilityRole="button" disabled={year >= current} style={styles.yearButton} onPress={()=>setYear(year+1)}>
        <Text style={[styles.label,year >= current && styles.disabled]}>{localized("السنة التالية","Next year")}</Text>
      </Pressable>
    </View>
    {loading ? <ActivityIndicator color={palette.accent}/> : error ?
      <Pressable accessibilityRole="button" onPress={()=>setRetry(n=>n+1)} style={styles.yearButton}>
        <Text style={styles.label}>{localized("تعذّر تحميل الشهور · إعادة المحاولة","Could not load months · Retry")}</Text>
      </Pressable> :
      <FlatList key={columns} numColumns={columns} data={months} keyExtractor={item=>String(item.month)}
        columnWrapperStyle={styles.row} contentContainerStyle={styles.list}
        renderItem={({item})=>{
          const name = monthName.format(new Date(year,item.month,1));
          const count = number.format(item.count);
          const reviewed = number.format(item.reviewed ?? 0);
          return <Pressable accessibilityRole="button" disabled={!item.count} onPress={()=>open(item,name)}
            style={[styles.card,!item.count && styles.disabled]}>
            {item.cover && <Image source={{uri:item.cover}} recyclingKey={item.cover} contentFit="cover" style={styles.image}/>}
            <Text style={styles.label}>{name}</Text>
            <Text style={styles.caption}>{item.reviewed ? localized(`رُوجع ${reviewed} من ${count}`,`${reviewed} of ${count} reviewed`) : count}</Text>
          </Pressable>;
        }}/>
    }
  </SafeAreaView>;
}

const useStyles = themedStyles(palette => StyleSheet.create({
  screen:{flex:1,backgroundColor:palette.background,paddingHorizontal:Spacing.lg},
  yearRow:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8},
  yearButton:{minHeight:48,justifyContent:"center",flexShrink:1},
  year:{fontFamily:Typography.fontFamily.bold,color:palette.text,fontSize:24},
  label:{fontFamily:Typography.fontFamily.bold,color:palette.text,textAlign:"auto"},
  caption:{fontFamily:"Thmanyah-Sans",color:palette.textSecondary,textAlign:"auto"},
  row:{gap:8}, list:{gap:8,paddingBottom:16},
  card:{flex:1,padding:8,gap:4,borderRadius:14,backgroundColor:palette.surface},
  image:{height:64,borderRadius:8},
  disabled:{opacity:0.5},
}));
