/**
 * Farz Design System - Typography Scale
 * Consistent typography using Thmanyah Arabic fonts
 */

import { Spacing } from './spacing';

export const Typography = {
  // Font families
  fontFamily: {
    regular: 'Thmanyah-Regular',
    medium: 'Thmanyah-Medium',
    bold: 'Thmanyah-Bold',
    black: 'Thmanyah-Black',
    light: 'Thmanyah-Light',
  },

  // Font weights
  fontWeight: {
    light: '300' as const,
    regular: '400' as const,
    medium: '500' as const,
    bold: '700' as const,
    black: '900' as const,
  },

  // Type scale
  size: {
    xs: Spacing.fontSize.xs,
    sm: Spacing.fontSize.sm,
    md: Spacing.fontSize.md,
    lg: Spacing.fontSize.lg,
    xl: Spacing.fontSize.xl,
    xxl: Spacing.fontSize.xxl,
    xxxl: Spacing.fontSize.xxxl,
    display: Spacing.fontSize.display,
    hero: Spacing.fontSize.hero,
  },

  // Line heights
  lineHeight: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },

  // Letter spacing
  letterSpacing: {
    tight: -0.5,
    normal: 0,
    wide: 0.5,
    wider: 1,
  },

  // Pre-defined text styles
  styles: {
    // Headings
    h1: {
      fontFamily: 'Thmanyah-Black',
      fontSize: Spacing.fontSize.display,
      lineHeight: Spacing.fontSize.display * 1.2,
      fontWeight: '900',
      letterSpacing: -0.5,
    },
    h2: {
      fontFamily: 'Thmanyah-Bold',
      fontSize: Spacing.fontSize.xxxl,
      lineHeight: Spacing.fontSize.xxxl * 1.2,
      fontWeight: '700',
      letterSpacing: -0.5,
    },
    h3: {
      fontFamily: 'Thmanyah-Bold',
      fontSize: Spacing.fontSize.xxl,
      lineHeight: Spacing.fontSize.xxl * 1.2,
      fontWeight: '700',
      letterSpacing: 0,
    },
    h4: {
      fontFamily: 'Thmanyah-Bold',
      fontSize: Spacing.fontSize.xl,
      lineHeight: Spacing.fontSize.xl * 1.2,
      fontWeight: '700',
      letterSpacing: 0,
    },

    // Body text
    body1: {
      fontFamily: 'Thmanyah-Regular',
      fontSize: Spacing.fontSize.lg,
      lineHeight: Spacing.fontSize.lg * 1.5,
      fontWeight: '400',
      letterSpacing: 0,
    },
    body2: {
      fontFamily: 'Thmanyah-Regular',
      fontSize: Spacing.fontSize.md,
      lineHeight: Spacing.fontSize.md * 1.5,
      fontWeight: '400',
      letterSpacing: 0,
    },
    body3: {
      fontFamily: 'Thmanyah-Regular',
      fontSize: Spacing.fontSize.sm,
      lineHeight: Spacing.fontSize.sm * 1.5,
      fontWeight: '400',
      letterSpacing: 0,
    },

    // Special text
    button: {
      fontFamily: 'Thmanyah-Bold',
      fontSize: Spacing.fontSize.lg,
      lineHeight: Spacing.fontSize.lg * 1.2,
      fontWeight: '700',
      letterSpacing: 0.5,
    },
    caption: {
      fontFamily: 'Thmanyah-Regular',
      fontSize: Spacing.fontSize.xs,
      lineHeight: Spacing.fontSize.xs * 1.5,
      fontWeight: '400',
      letterSpacing: 0,
    },
    overline: {
      fontFamily: 'Thmanyah-Medium',
      fontSize: Spacing.fontSize.xs,
      lineHeight: Spacing.fontSize.xs * 1.5,
      fontWeight: '500',
      letterSpacing: 1,
    },
  },
} as const;

export type TypographyStyle = keyof typeof Typography.styles;
export type FontFamilyKey = keyof typeof Typography.fontFamily;
export type FontWeightKey = keyof typeof Typography.fontWeight;