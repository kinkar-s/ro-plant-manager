/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import "@/global.css";

import { Platform, ViewStyle } from "react-native";

export type ThemeMode = "light" | "dark" | "system";

export const LightColors = {
  background: "#F5F9FD",
  surface: "#FFFFFF",
  surfaceMuted: "#EDF4FC",
  text: "#0F2942",
  textMuted: "#647A91",
  primary: "#136CB8",
  primaryDark: "#0E5696",
  primarySoft: "#E3F0FB",
  accent: "#1E88E5",
  onPrimary: "#FFFFFF",
  heroSubtext: "#D7ECFF",
  border: "#E2EDF8",
  divider: "#EAF1F8",
  shadow: "#0E5696",
  success: "#1E8E5A",
  successSoft: "#E6F7ED",
  warning: "#C47B12",
  warningSoft: "#FEF4E2",
  danger: "#D13D47",
  dangerSoft: "#FDECEC",
};

export type AppColors = typeof LightColors;

export const DarkColors: AppColors = {
  background: "#08131E",
  surface: "#102234",
  surfaceMuted: "#173049",
  text: "#F3F8FD",
  textMuted: "#8FA9C2",
  primary: "#3898F0",
  primaryDark: "#136CB8",
  primarySoft: "#16334F",
  accent: "#5BB2FF",
  onPrimary: "#FFFFFF",
  heroSubtext: "#CBE6FF",
  border: "#1E3852",
  divider: "#1A324A",
  shadow: "#000000",
  success: "#4ADE80",
  successSoft: "#123826",
  warning: "#FBBF24",
  warningSoft: "#3D2B0D",
  danger: "#F87171",
  dangerSoft: "#3D1519",
};

export type ThemeColor = keyof AppColors;

export function getCardShadow(colors: AppColors, isDark: boolean): ViewStyle {
  if (isDark) {
    return {
      borderWidth: 1,
      borderColor: colors.border,
    };
  }
  return Platform.select<ViewStyle>({
    ios: {
      borderWidth: 1,
      borderColor: colors.border,
      shadowColor: colors.shadow,
      shadowOpacity: 0.08,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
    },
    android: {
      borderWidth: 1,
      borderColor: colors.border,
      elevation: 3,
      shadowColor: colors.shadow,
    },
    default: {
      borderWidth: 1,
      borderColor: colors.border,
    },
  })!;
}

export const Colors: Record<"light" | "dark", AppColors> = {
  light: LightColors,
  dark: DarkColors,
};

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
