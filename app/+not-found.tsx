import { themedStyles, useAppearance } from "@/constants/appearance";
import { BG_COLOR, GREEN, TEXT_COLOR } from "@/constants/constants";
import { translations } from "@/constants/translations";
import { Link, Stack } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

export default function NotFoundScreen() {
  const styles = useStyles();
  return (
    <>
      <Stack.Screen options={{ title: translations.pageNotFound, headerShown: false }} />
      <View style={styles.container}>
        <Text style={styles.emoji}>📷</Text>
        <Text style={styles.title}>{translations.pageNotFound}</Text>
        <Text style={styles.message}>
          {translations.screenNotFound}
        </Text>

        <Link href="/(tabs)/home" style={styles.link}>
          <Text style={styles.linkText}>{translations.backToHome}</Text>
        </Link>
      </View>
    </>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    backgroundColor: palette.background,
    gap: 12,
  },
  emoji: {
    fontSize: 48,
    marginBottom: 8,
  },
  title: {
    fontFamily: "Thmanyah-Bold",
    fontSize: 24,
    color: palette.text,
    textAlign: "center",
  },
  message: {
    fontFamily: "Thmanyah-Regular",
    fontSize: 15,
    color: "gray",
    textAlign: "center",
  },
  link: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 24,
    backgroundColor: "#193F35",
  },
  linkText: {
    fontFamily: "Thmanyah-Bold",
    fontSize: 15,
    color: GREEN,
  },
}));
