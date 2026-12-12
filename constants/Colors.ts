/**
 * Farz Design System - Color Palette
 * Modern, calming, premium color scheme
 */

export const Colors = {
  collection: {
    memories: "#3C493F", random: "#355E9B", duplicates: "#714DA3",
    calendar: "#49473E", library: "#25473C",
  },
  review: {
    keep: "#26624F", discard: "#A74E3B", share: "#786038", utility: "#596E63",
    summary: "#29594E", mint: "#AEE9CF", gold: "#EBCD85",
  },
  sheet: { background: "#243746", option: "#314A58", action: "#334C60" },
  // Primary Colors
  primary: {
    main: '#8DBBFF',      // Bright lime green
    light: '#d4f5a3',     // Light green
    dark: '#9bc93d',      // Dark green
  },

  // Secondary Colors
  secondary: {
    main: '#4A90E2',      // Trustworthy blue
    light: '#7ab3f0',     // Light blue
    dark: '#357abd',      // Dark blue
  },

  // Accent Colors
  accent: {
    keep: '#29b571',      // Success green
    trash: '#D96049',     // Delete pink
    warning: '#FFD700',   // Gold warning
    error: '#FF6B6B',     // Error red
  },

  // Neutral Colors
  neutral: {
    white: '#ffffff',
    black: '#000000',
    gray50: '#f8f9fa',
    gray100: '#f1f3f5',
    gray200: '#e9ecef',
    gray300: '#dee2e6',
    gray400: '#ced4da',
    gray500: '#adb5bd',
    gray600: '#868e96',
    gray700: '#495057',
    gray800: '#343a40',
    gray900: '#212529',
  },

  // Dark Theme Colors
  dark: {
    background: '#171918',      // Main background
    surface: '#282B28',         // Card/surface background
    surfaceLight: '#393D38',    // Elevated surface
    border: '#393D38',          // Border color
    text: '#ffffff',            // Primary text
    textSecondary: 'rgba(255,255,255,0.7)',  // Secondary text
    textTertiary: 'rgba(255,255,255,0.5)',   // Tertiary text
  },

  // Light Theme Colors
  light: {
    background: '#edf2f5',      // Main background
    surface: '#ffffff',         // Card/surface background
    surfaceLight: '#f8f9fa',    // Elevated surface
    border: '#e9ecef',          // Border color
    text: '#464343ff',          // Primary text
    textSecondary: 'rgba(70,67,67,0.7)',  // Secondary text
    textTertiary: 'rgba(70,67,67,0.5)',   // Tertiary text
  },

  // Gradients
  gradients: {
    primary: ['#8DBBFF', '#9bc93d'],
    dark: ['#282B28', '#171918'],
    keep: ['#29b571', '#20a855'],
    trash: ['#D96049', '#A64032'],
  },

  // Overlay Colors
  overlay: {
    keep: 'rgba(41, 181, 113, 0.9)',
    trash: 'rgba(217, 96, 73, 0.9)',
    dark: 'rgba(0, 0, 0, 0.6)',
    light: 'rgba(255, 255, 255, 0.2)',
  },
};

export type ColorTheme = 'light' | 'dark';