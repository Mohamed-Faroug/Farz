import { Colors, Spacing, Typography } from "@/constants/designSystem";
import { localized, useLanguage } from "@/constants/language";
import { StyleSheet, Text, View } from "react-native";

type Props = { reviewedCount: number; totalCount: number; loadedOnly?: boolean };

export default function SessionProgress({reviewedCount,totalCount,loadedOnly}: Props) {
  const number = new Intl.NumberFormat(useLanguage());
  const done = number.format(Math.min(reviewedCount,totalCount));
  const total = number.format(totalCount);
  const label = loadedOnly
    ? localized(`رُوجع ${done} من ${total} محمّلة`, `${done} of ${total} loaded items reviewed`)
    : localized(`رُوجع ${done} من ${total}`, `${done} of ${total} reviewed`);
  return <View accessible accessibilityLabel={label} style={styles.container}>
    <Text style={styles.label}>{done} / {total}</Text>
    {loadedOnly && <Text style={styles.scope}>{localized("محمّلة","loaded")}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  container:{backgroundColor:Colors.primary.main,paddingVertical:Spacing.sm,paddingHorizontal:Spacing.md,
    borderRadius:Spacing.radius.lg,alignItems:"center"},
  label:{...Typography.styles.caption,color:Colors.dark.background,writingDirection:"ltr"},
  scope:{fontFamily:"Thmanyah-Sans",fontSize:12,color:Colors.dark.background},
});
