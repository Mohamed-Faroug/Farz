import { themedStyles, useAppearance } from "@/constants/appearance";
import { localized } from "@/constants/language";
import { Colors, Shadows, Spacing, TEXT_COLOR, Typography } from "@/constants/constants";
import { translations } from "@/constants/translations";
import { Images } from "lucide-react-native";
import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  onRequestPermission: () => void;
  isLoading?: boolean;
  isDenied?: boolean;
};

const PermissionScreen = ({
  onRequestPermission,
  isLoading = false,
  isDenied = false,
}: Props) => {
  const styles = useStyles();
  const { palette } = useAppearance();
  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Images color={palette.text} size={48} />
      </View>
      <Text style={styles.title}>{translations.accessYourGallery}</Text>
      <Text style={styles.subtitle}>
        {translations.permissionSubtitle}
      </Text>
      {isDenied && (
        <Text style={styles.deniedText}>
          {translations.permissionDenied}
        </Text>
      )}
      <Pressable
        style={[styles.button, isLoading && styles.buttonDisabled]}
        onPress={onRequestPermission}
        disabled={isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color={palette.text} />
        ) : (
          <Text style={styles.buttonText}>
            {isDenied ? localized("فتح الإعدادات","Open settings") : translations.allowAccess}
          </Text>
        )}
      </Pressable>
    </View>
  );
};

export default PermissionScreen;

const useStyles = themedStyles(palette => StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.lg,
    backgroundColor: palette.background,
  },
  iconWrap: {
    width: Spacing.icon.xxl * 2.5,
    height: Spacing.icon.xxl * 2.5,
    borderRadius: Spacing.icon.xxl * 1.25,
    backgroundColor: Colors.accent.keep,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  title: {
    ...Typography.styles.h3,
    color: palette.text,
    textAlign: "center",
  },
  subtitle: {
    ...Typography.styles.body2,
    color: palette.textSecondary,
    textAlign: "center",
    lineHeight: Spacing.fontSize.md * Typography.lineHeight.normal,
  },
  deniedText: {
    ...Typography.styles.body3,
    color: Colors.accent.trash,
    textAlign: "center",
    lineHeight: Spacing.fontSize.sm * Typography.lineHeight.normal,
  },
  button: {
    backgroundColor: Colors.accent.keep,
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.xxl,
    borderRadius: Spacing.radius.lg,
    marginTop: Spacing.xl,
    minWidth: Spacing.icon.xxl * 4,
    alignItems: "center",
    ...Shadows.components.button,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  buttonText: {
    ...Typography.styles.button,
    color: palette.background,
  },
}));
