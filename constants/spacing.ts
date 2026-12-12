/**
 * Farz Design System - Spacing Scale
 * Consistent spacing system based on 4px grid
 */

export const Spacing = {
  // Base spacing units
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,

  // Semantic spacing
  screenPadding: 20,
  cardPadding: 20,
  buttonPadding: 16,
  iconPadding: 8,

  // Component-specific spacing
  headerHeight: 60,
  tabBarHeight: 80,
  cardGap: 16,
  sectionGap: 24,

  // Border radius
  radius: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 20,
    xxl: 28,
    full: 9999,
  },

  // Icon sizes
  icon: {
    xs: 16,
    sm: 20,
    md: 24,
    lg: 26,
    xl: 32,
    xxl: 48,
  },

  // Font sizes
  fontSize: {
    xs: 10,
    sm: 12,
    md: 14,
    lg: 16,
    xl: 18,
    xxl: 20,
    xxxl: 24,
    display: 32,
    hero: 72,
  },
} as const;

export type SpacingKey = keyof typeof Spacing;
export type RadiusKey = keyof typeof Spacing.radius;
export type IconSizeKey = keyof typeof Spacing.icon;
export type FontSizeKey = keyof typeof Spacing.fontSize;