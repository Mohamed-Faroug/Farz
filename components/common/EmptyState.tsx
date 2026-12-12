import { themedStyles, useAppearance } from "@/constants/appearance";
import { Colors, Spacing, TEXT_COLOR, Typography } from "@/constants/constants";
import { LucideIcon } from "lucide-react-native";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  icon: LucideIcon;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

const EmptyState = ({
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
}: Props) => {
  const styles = useStyles();
  const { palette } = useAppearance();
  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Icon color={palette.text} size={40} />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} style={styles.actionButton}>
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

export default EmptyState;

const useStyles = themedStyles(palette => StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.md,
  },
  iconWrap: {
    width: Spacing.icon.xxl * 2,
    height: Spacing.icon.xxl * 2,
    borderRadius: Spacing.icon.xxl,
    backgroundColor: Colors.accent.keep,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  title: {
    ...Typography.styles.h3,
    color: palette.text,
    textAlign: "center",
  },
  message: {
    ...Typography.styles.body2,
    color: palette.textSecondary,
    textAlign: "center",
    lineHeight: Spacing.fontSize.md * Typography.lineHeight.normal,
  },
  actionButton: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    borderRadius: Spacing.radius.full,
    backgroundColor: Colors.neutral.black,
  },
  actionText: {
    ...Typography.styles.button,
    color: Colors.accent.keep,
  },
}));
