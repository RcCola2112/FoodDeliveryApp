/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

export const Brand = {
  primaryOrange: '#FF6A00',
  darkNavyBlue: '#0D2B45',
  accentOrange: '#FF8C42',
  deepBlue: '#1F4E79',
  backgroundLight: '#F8F9FB',
  cardBackground: '#FFFFFF',
  border: '#E5E7EB',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
} as const;

export const Colors = {
  light: {
    text: Brand.textPrimary,
    background: Brand.backgroundLight,
    surface: Brand.cardBackground,
    tint: Brand.primaryOrange,
    icon: Brand.darkNavyBlue,
    border: Brand.border,
    placeholder: Brand.textSecondary,
    tabIconDefault: Brand.textSecondary,
    tabIconSelected: Brand.primaryOrange,
    primary: Brand.primaryOrange,
    accent: Brand.accentOrange,
    secondary: Brand.deepBlue,
    header: Brand.darkNavyBlue,
  },
  dark: {
    text: '#E5E7EB',
    background: '#0B1220',
    surface: '#111827',
    tint: Brand.primaryOrange,
    icon: '#D1D5DB',
    border: '#374151',
    placeholder: '#9CA3AF',
    tabIconDefault: '#9CA3AF',
    tabIconSelected: Brand.primaryOrange,
    primary: Brand.primaryOrange,
    accent: Brand.accentOrange,
    secondary: Brand.deepBlue,
    header: Brand.darkNavyBlue,
  },
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});

// Centralized layout tokens
export const Spacing = {
  xsmall: 4,
  small: 8,
  medium: 16,
  large: 20,
  xlarge: 24,
};

export const Radii = {
  small: 8,
  default: 12,
  large: 16,
};

export const Elevation = {
  low: 2,
  medium: 4,
  high: 8,
};
