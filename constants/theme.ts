/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

const tintColorLight = '#0a7ea4';
const tintColorDark = '#fff';

export const Colors = {
  light: {
    text: '#11181C',
    background: '#F8F9FA',
    card: '#FFFFFF',
    border: '#EAEAEA',
    tint: '#3B82F6',
    icon: '#687076',
    tabIconDefault: '#687076',
    tabIconSelected: '#3B82F6',
    destructive: '#E74C3C',
    gradientStart: '#ADD8E6',
    gradientEnd: '#E0FFFF',
    fabAssignments: '#FF5733',
    fabCourses: '#28A745',
    fabForum: '#6F42C1',
    fabLibrary: '#17A2B8',
  },
  dark: {
    text: '#FFFFFF',
    background: '#121212',
    card: 'rgba(30, 30, 30, 0.8)',
    border: '#2C2D30',
    tint: '#3B82F6',
    icon: '#B0B0B0',
    tabIconDefault: '#B0B0B0',
    tabIconSelected: '#3B82F6',
    destructive: '#FF4C4C',
    gradientStart: '#1A1A2E',
    gradientEnd: '#16213E',
    fabAssignments: '#FF5733',
    fabCourses: '#28A745',
    fabForum: '#6F42C1',
    fabLibrary: '#17A2B8',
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
