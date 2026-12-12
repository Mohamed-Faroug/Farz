import { Dimensions } from "react-native";
import { Colors } from "./Colors";
import { Shadows } from "./shadows";
import { Spacing } from "./spacing";
import { Typography } from "./typography";

// Re-export design system for backward compatibility
export { Colors, Shadows, Spacing, Typography };

// Design System Constants (using centralized values)
export const SPACING = Spacing.xl;
export const TAB_ITEM_SIZE = Spacing.icon.lg;

// Colors (using design system)
export const TEXT_COLOR = "#F2F6F0";
export const BG_COLOR = "#171918";
export const GREEN = Colors.accent.keep;

// Dynamic dimension helpers
export function useDynamicDimensions() {
  const { width, height } = Dimensions.get("window");
  
  return {
    width,
    height,
    tabBarWidth: width * 0.75,
    cardWidth: width - Spacing.lg * 2,
    cardHeight: height * 0.72,
  };
}

// Legacy exports for backward compatibility (uses initial dimensions)
const { width: initialWidth, height: initialHeight } = Dimensions.get("window");
export const TABBAR_WIDTH = initialWidth * 0.75;
export const CARD_WIDTH = initialWidth - Spacing.lg * 2;
export const CARD_HEIGHT = initialHeight * 0.72;

// Animation Constants
export const SPRING_CONFIG = { damping: 60, stiffness: 1000 };
export const SWIPE_THRESHOLD = Spacing.icon.xxl;
export const SWIPE_VELOCITY_THRESHOLD = 800;

// UI Constants
export const MAX_VISIBLE_STACK = 4;
export const PREFETCH_AHEAD_COUNT = 3;
