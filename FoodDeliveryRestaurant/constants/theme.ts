/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';
import { COLORS } from './colors'

const PRIMARY = COLORS.primary
const SECONDARY = COLORS.secondary
const ACCENT = COLORS.card
const BG = COLORS.background

export const Colors = {
  light: {
    text: COLORS.textPrimary,
    background: BG,
    tint: PRIMARY,
    icon: SECONDARY,
    tabIconDefault: COLORS.textSecondary,
    tabIconSelected: PRIMARY,
    primary: PRIMARY,
    secondary: SECONDARY,
    accent: ACCENT,
    card: COLORS.card,
    success: COLORS.success,
    warning: COLORS.warning,
    error: COLORS.error,
  },
  dark: {
    text: '#ECEDEE',
    background: '#000',
    tint: PRIMARY,
    icon: '#ECEDEE',
    tabIconDefault: '#9BA1A6',
    tabIconSelected: PRIMARY,
    primary: PRIMARY,
    secondary: SECONDARY,
    accent: ACCENT,
    card: '#1a1a1a',
    success: COLORS.success,
    warning: COLORS.warning,
    error: COLORS.error,
  },
};

export const Spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
}

export const Typography = {
  title: { fontSize: 24, fontWeight: '700' },
  section: { fontSize: 18, fontWeight: '600' },
  body: { fontSize: 15, fontWeight: '400' },
  small: { fontSize: 13, fontWeight: '400' },
}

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
