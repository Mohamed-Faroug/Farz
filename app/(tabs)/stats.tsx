import { themedStyles, useAppearance } from "@/constants/appearance";
import { localized, useLanguage } from "@/constants/language";
import { ScreenHeader } from "@/components/common/ScreenHeader";
import { BG_COLOR, Colors, GREEN, Shadows, Spacing, TEXT_COLOR, Typography } from "@/constants/constants";
import { translations } from "@/constants/translations";
import { useAppState } from "@/context/AppStateContext";
import { formatBytes } from "@/utils/formatBytes";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type StatRowProps = {
  label: string;
  value: string;
  highlight?: boolean;
};

function StatRow({ label, value, highlight }: StatRowProps) {
  const styles = useStyles();
  return (
    <View style={styles.statRow}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, highlight && styles.highlightValue]}>
        {value}
      </Text>
    </View>
  );
}

export default function StatsScreen() {
  const styles = useStyles();
  const { palette } = useAppearance();
  const number = new Intl.NumberFormat(useLanguage());
  const {
    reviewedCount,
    keptCount,
    trashCount,
    deletedCount,
    freedBytesTotal,
    pendingTrashBytes,
    trashQueue,
    resetSession,
  } = useAppState();
  const [isResetting, setIsResetting] = useState(false);

  const handleReset = () => {
    Alert.alert(
      translations.resetSessionAlert,
      translations.resetAlertMessage,
      [
        { text: translations.cancel, style: "cancel" },
        {
          text: translations.reset,
          style: "destructive",
          onPress: async () => {
            setIsResetting(true);
            try { await resetSession(); }
            catch { Alert.alert(localized("تعذّرت إعادة الضبط","Could not reset the session")); }
            finally { setIsResetting(false); }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={{gap:20,paddingBottom:20}}>
        <ScreenHeader title={translations.sessionStats}/>

      <View style={styles.card}>
        <StatRow label={translations.reviewed} value={number.format(reviewedCount)} />
        <StatRow label={translations.kept} value={number.format(keptCount)} />
        <StatRow label={translations.trash} value={number.format(trashCount)} />
        <StatRow label={translations.deletedFromDevice} value={number.format(deletedCount)} />
        <StatRow
          label={translations.spaceFreed}
          value={formatBytes(freedBytesTotal)}
          highlight
        />
        <StatRow
          label={translations.pendingInTrash}
          value={trashQueue.some(p => p.fileSize == null) ? localized("الحجم غير مكتمل", "Size incomplete") : formatBytes(pendingTrashBytes)}
        />
      </View>

      <Text style={styles.note}>
        {translations.statsNote}
      </Text>

      <Pressable
        style={[styles.resetButton, isResetting && styles.buttonDisabled]}
        onPress={handleReset}
        disabled={isResetting}
      >
        {isResetting ? (
          <ActivityIndicator color={palette.text} />
        ) : (
          <Text style={styles.resetButtonText}>{translations.resetSession}</Text>
        )}
      </Pressable>
    </ScrollView></SafeAreaView>
  );
}

const useStyles = themedStyles(palette => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.background,
    paddingHorizontal: 24,
    paddingTop: 10,
    gap: 20,
  },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 20,
    padding: 20,
    gap: 16,
  },
  statRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  statLabel: {
    ...Typography.styles.body2,
    color: palette.textSecondary,
  },
  statValue: {
    ...Typography.styles.h3,
    color: palette.text,
  },
  highlightValue: {
    color: GREEN,
  },
  note: {
    ...Typography.styles.body3,
    color: palette.textSecondary,
    lineHeight: Spacing.fontSize.md * Typography.lineHeight.normal,
  },
  resetButton: {
    backgroundColor: palette.surface,
    borderRadius: Spacing.radius.lg,
    paddingVertical: Spacing.lg,
    alignItems: "center",
    borderWidth: 1,
    borderColor: Colors.accent.trash,
    ...Shadows.components.button,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  resetButtonText: {
    ...Typography.styles.button,
    color: Colors.accent.trash,
  },
}));
