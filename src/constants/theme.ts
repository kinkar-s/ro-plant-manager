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
  sevaGold: "#D97706",
  sevaGoldSoft: "#FEF3C7",
  waterCyan: "#1B6B93",
  divider: "#EAF1F8",
  shadow: "#0E5696",
  success: "#1E8E5A",
  successSoft: "#E6F7ED",
  warning: "#C47B12",
  warningSoft: "#FEF4E2",
  danger: "#D13D47",
  dangerSoft: "#FDECEC",
  inputBg: "#F7FAFE",
};

export type AppColors = typeof LightColors;

export const DarkColors: AppColors = {
  background: "#091B3A",
  surface: "#16386E",
  surfaceMuted: "#0F2C59",
  text: "#F3F8FD",
  textMuted: "#8FA9C2",
  primary: "#38BDF8",
  primaryDark: "#0F2C59",
  primarySoft: "rgba(56, 189, 248, 0.16)",
  accent: "#38BDF8",
  onPrimary: "#FFFFFF",
  heroSubtext: "#CBE6FF",
  border: "rgba(56, 189, 248, 0.24)",
  sevaGold: "#F59E0B",
  sevaGoldSoft: "#FDE68A",
  waterCyan: "#38BDF8",
  divider: "#1A324A",
  shadow: "#000000",
  success: "#10B981",
  successSoft: "#123826",
  warning: "#FBBF24",
  warningSoft: "#3D2B0D",
  danger: "#EF4444",
  dangerSoft: "#3D1519",
  inputBg: "#102234",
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
export type CardAccentName =
  | "blue"
  | "teal"
  | "amber"
  | "emerald"
  | "rose"
  | "indigo";

export interface CardAccentStyle {
  cardBg: string;
  border: string;
  iconBg: string;
  iconColor: string;
  valueColor: string;
  badgeBg: string;
  badgeText: string;
}

export const LightCardAccents: Record<CardAccentName, CardAccentStyle> = {
  blue: {
    cardBg: "#F0F7FF",
    border: "#CBE2FA",
    iconBg: "#136CB8",
    iconColor: "#FFFFFF",
    valueColor: "#0B4C86",
    badgeBg: "#DCEEFF",
    badgeText: "#136CB8",
  },
  teal: {
    cardBg: "#EFFBF9",
    border: "#BFECE5",
    iconBg: "#0D9488",
    iconColor: "#FFFFFF",
    valueColor: "#0F665E",
    badgeBg: "#D7F6F1",
    badgeText: "#0D9488",
  },
  emerald: {
    cardBg: "#EFFBF4",
    border: "#C3EDD4",
    iconBg: "#16A34A",
    iconColor: "#FFFFFF",
    valueColor: "#146C35",
    badgeBg: "#DAF5E5",
    badgeText: "#15803D",
  },
  amber: {
    cardBg: "#FFF9EE",
    border: "#F9DFB2",
    iconBg: "#D97706",
    iconColor: "#FFFFFF",
    valueColor: "#9A5005",
    badgeBg: "#FEF0D4",
    badgeText: "#B45309",
  },
  rose: {
    cardBg: "#FFF2F3",
    border: "#F8C2C8",
    iconBg: "#DC2626",
    iconColor: "#FFFFFF",
    valueColor: "#B91C1C",
    badgeBg: "#FEE2E2",
    badgeText: "#DC2626",
  },
  indigo: {
    cardBg: "#F3F4FF",
    border: "#CFD6FC",
    iconBg: "#4F46E5",
    iconColor: "#FFFFFF",
    valueColor: "#3730A3",
    badgeBg: "#E4E7FF",
    badgeText: "#4338CA",
  },
};

export const DarkCardAccents: Record<CardAccentName, CardAccentStyle> = {
  blue: {
    cardBg: "#102840",
    border: "#1F4B73",
    iconBg: "#1E88E5",
    iconColor: "#FFFFFF",
    valueColor: "#7CC4FF",
    badgeBg: "#163B5E",
    badgeText: "#7CC4FF",
  },
  teal: {
    cardBg: "#0D2B2C",
    border: "#195252",
    iconBg: "#14B8A6",
    iconColor: "#FFFFFF",
    valueColor: "#5EEAD4",
    badgeBg: "#123F3F",
    badgeText: "#5EEAD4",
  },
  emerald: {
    cardBg: "#0E2B1D",
    border: "#1B5236",
    iconBg: "#22C55E",
    iconColor: "#FFFFFF",
    valueColor: "#6EE7B7",
    badgeBg: "#133E28",
    badgeText: "#4ADE80",
  },
  amber: {
    cardBg: "#2D210C",
    border: "#5E4314",
    iconBg: "#F59E0B",
    iconColor: "#FFFFFF",
    valueColor: "#FCD34D",
    badgeBg: "#423010",
    badgeText: "#FBBF24",
  },
  rose: {
    cardBg: "#331217",
    border: "#782430",
    iconBg: "#EF4444",
    iconColor: "#FFFFFF",
    valueColor: "#FCA5A5",
    badgeBg: "#4C1921",
    badgeText: "#F87171",
  },
  indigo: {
    cardBg: "#191B3A",
    border: "#323775",
    iconBg: "#6366F1",
    iconColor: "#FFFFFF",
    valueColor: "#A5B4FC",
    badgeBg: "#242754",
    badgeText: "#A5B4FC",
  },
};

export function getCardAccents(isDark: boolean) {
  return isDark ? DarkCardAccents : LightCardAccents;
}
