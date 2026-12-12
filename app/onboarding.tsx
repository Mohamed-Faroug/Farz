import { themedStyles, useAppearance } from "@/constants/appearance";
import { Colors } from "@/constants/designSystem";
import { localized } from "@/constants/language";
import { translations } from "@/constants/translations";
import { markOnboardingComplete } from "@/storage/onboardingStorage";
import { useRouter } from "expo-router";
import { Check, Sparkles, Trash2 } from "lucide-react-native";
import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function OnboardingScreen() {
  const styles = useStyles();
  const { palette } = useAppearance();
  const router = useRouter();

  const handleGetStarted = async () => {
    await markOnboardingComplete();
    router.replace("/(tabs)/home");
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.appName}>{translations.appName}</Text>
        <Text style={styles.tagline}>
          {localized("رتّب مكتبة صورك بالسحب، واختر ما تريد الاحتفاظ به.", "Review your library one swipe at a time.")}
        </Text>

        <View style={styles.featureList}>
          <View style={styles.featureRow}>
            <Check color={palette.text} size={22} />
            <Text style={styles.featureText}>{localized("اسحب يمينًا للاحتفاظ بالصورة", "Swipe right to keep")}</Text>
          </View>
          <View style={styles.featureRow}>
            <Trash2 color={palette.text} size={22} />
            <Text style={styles.featureText}>{localized("اسحب يسارًا لإضافتها إلى قائمة الحذف", "Swipe left to queue for deletion")}</Text>
          </View>
          <View style={styles.featureRow}>
            <Sparkles color={palette.text} size={22} />
            <Text style={styles.featureText}>{localized("راجع صورة واحدة في كل مرة", "Review one photo at a time")}</Text>
          </View>
        </View>
      </ScrollView>

      <Pressable style={styles.button} onPress={handleGetStarted}>
        <Text style={styles.buttonText}>{localized("ابدأ الآن", "Get started")}</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.background,
    paddingHorizontal: 24,
    paddingBottom: 32,
    justifyContent: "space-between",
  },
  content: {
    flexGrow: 1,
    paddingVertical: 20,
    justifyContent: "center",
    gap: 24,
  },
  appName: {
    fontFamily: "Thmanyah-Bold",
    fontSize: 36,
    color: palette.text,
    textAlign:"auto",
  },
  tagline: {
    fontFamily: "Thmanyah-Regular",
    fontSize: 18,
    color: palette.textSecondary,
    lineHeight: 32,
    textAlign:"auto",
  },
  featureList: {
    gap: 16,
    marginTop: 8,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  featureText: {
    flexShrink: 1,
    lineHeight: 29,
    fontFamily: "Thmanyah-Bold",
    fontSize: 16,
    color: palette.text,
  },
  button: {
    backgroundColor: Colors.review.gold,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: "center",
  },
  buttonText: {
    fontFamily: "Thmanyah-Bold",
    fontSize: 18,
    color: palette.background,
  },
}));
