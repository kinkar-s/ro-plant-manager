import { en, type TranslationKey } from "./en";
import { gu } from "./gu";
import { hi } from "./hi";

export type AppLanguage = "en" | "hi" | "gu";

export const LANGUAGES: { code: AppLanguage; label: string; nativeLabel: string }[] = [
  { code: "en", label: "English", nativeLabel: "English" },
  { code: "hi", label: "Hindi", nativeLabel: "हिंदी" },
  { code: "gu", label: "Gujarati", nativeLabel: "ગુજરાતી" },
];

export const translations: Record<AppLanguage, Record<TranslationKey, string>> = {
  en,
  hi,
  gu,
};

export type { TranslationKey };
