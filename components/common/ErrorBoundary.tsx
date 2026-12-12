import { Colors, Spacing, TEXT_COLOR, Typography } from "@/constants/constants";
import { translations } from "@/constants/translations";
import { AlertTriangle } from "lucide-react-native";
import React, { Component, ErrorInfo, ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type Props = {
  children: ReactNode;
  fallback?: ReactNode;
};

type State = {
  hasError: boolean;
  error: Error | null;
};

class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <View style={styles.container}>
          <View style={styles.iconWrap}>
            <AlertTriangle color={TEXT_COLOR} size={40} />
          </View>
          <Text style={styles.title}>{translations.error}</Text>
          <Text style={styles.message}>
            {this.state.error?.message || translations.somethingWentWrong}
          </Text>
          <Pressable onPress={this.handleReset} style={styles.actionButton}>
            <Text style={styles.actionText}>{translations.tryAgain}</Text>
          </Pressable>
        </View>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.md,
    flex: 1,
  },
  iconWrap: {
    width: Spacing.icon.xxl * 2,
    height: Spacing.icon.xxl * 2,
    borderRadius: Spacing.icon.xxl,
    backgroundColor: Colors.accent.trash,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  title: {
    ...Typography.styles.h3,
    color: TEXT_COLOR,
    textAlign: "center",
  },
  message: {
    ...Typography.styles.body2,
    color: Colors.neutral.gray500,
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
});