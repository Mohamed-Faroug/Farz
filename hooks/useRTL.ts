/**
 * RTL (Right-to-Left) Support Hook
 * Provides utilities for Arabic RTL layout and gestures
 */

import { useLanguage, language } from '@/constants/language';
import { useMemo } from 'react';
import { I18nManager, Platform } from 'react-native';

export const RTL_CONFIG = {
  // Swipe directions for RTL (Arabic)
  swipe: {
    // In RTL: swipe RIGHT (positive X) = trash, swipe LEFT (negative X) = keep
    // This is reversed from LTR for intuitive Arabic UX
    trashDirection: 1,      // Positive X (right in RTL)
    keepDirection: -1,      // Negative X (left in RTL)
  },

  // Layout directions
  layout: {
    start: 'right',    // RTL start is right
    end: 'left',       // RTL end is left
  },

  // Icon mirroring
  icons: {
    mirror: true,
  },
} as const;

export type RTLDirection = 'rtl' | 'ltr';

/**
 * Hook to detect and manage RTL layout
 */
export function useRTL() {
  const isRTL = useLanguage() === "ar";
  const isArabic = isRTL; // App is Arabic-first

  const direction = isRTL ? 'rtl' : 'ltr';

  const rtlStyles = useMemo(() => {
    if (!isRTL) return {};

    return {
      // Flip flex directions
      row: { flexDirection: 'row-reverse' as const },
      column: { flexDirection: 'column' as const },

      // Alignments
      alignStart: { alignItems: 'flex-end' as const },
      alignEnd: { alignItems: 'flex-start' as const },
      justifyStart: { justifyContent: 'flex-end' as const },
      justifyEnd: { justifyContent: 'flex-start' as const },

      // Text alignment
      textAlign: { textAlign: 'right' as const },
      textAlignStart: { textAlign: 'right' as const },
      textAlignEnd: { textAlign: 'left' as const },

      // Writing direction
      writingDirection: { writingDirection: 'rtl' as const },
    };
  }, [isRTL]);

  const getSwipeDirection = (action: 'keep' | 'trash') => {
    if (!isRTL) {
      // LTR: left = trash, right = keep
      return action === 'trash' ? -1 : 1;
    }
    // RTL: right = trash, left = keep (reversed for Arabic)
    return action === 'trash' ? 1 : -1;
  };

  const mirrorIcon = (iconName: string): string => {
    if (!isRTL || !RTL_CONFIG.icons.mirror) return iconName;

    // Mirror common directional icons
    const mirrorMap: Record<string, string> = {
      'arrow-right': 'arrow-left',
      'arrow-left': 'arrow-right',
      'chevron-right': 'chevron-left',
      'chevron-left': 'chevron-right',
      'log-out': 'log-in',
      'log-in': 'log-out',
    };

    return mirrorMap[iconName] || iconName;
  };

  return {
    isRTL,
    isArabic,
    direction,
    rtlStyles,
    getSwipeDirection,
    mirrorIcon,
    layout: RTL_CONFIG.layout,
  };
}

/**
 * Hook to get RTL-aware animated style
 */
export function useRTLAnimatedStyle(rtlStyle: any, ltrStyle: any) {
  const { isRTL } = useRTL();

  return isRTL ? rtlStyle : ltrStyle;
}

/**
 * Utility to force RTL layout
 */
export function forceRTL() {
  if (Platform.OS === 'web') {
    document.documentElement.dir = 'rtl';
    document.documentElement.lang = 'ar';
  }
}

/**
 * Check if device is in RTL mode
 */
export function isRTLMode(): boolean {
  return language() === "ar";
}