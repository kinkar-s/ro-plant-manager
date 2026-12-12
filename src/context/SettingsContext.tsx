import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useColorScheme } from "react-native";

import { translations, type AppLanguage, type TranslationKey } from "../constants/i18n";
import { DarkColors, LightColors, type AppColors, type ThemeMode } from "../constants/theme";

const STORAGE_THEME_KEY = "ro_app_theme_mode";
const STORAGE_LANG_KEY = "ro_app_language";

interface SettingsContextValue {
  themeMode: ThemeMode;
  isDark: boolean;
  colors: AppColors;
  setThemeMode: (mode: ThemeMode) => Promise<void>;
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => Promise<void>;
  t: (key: TranslationKey) => string;
  ready: boolean;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [themeMode, setThemeModeState] = useState<ThemeMode>("system");
  const [language, setLanguageState] = useState<AppLanguage>("en");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    const loadPreferences = async () => {
      try {
        const [storedTheme, storedLanguage] = await AsyncStorage.multiGet([
          STORAGE_THEME_KEY,
          STORAGE_LANG_KEY,
        ]);
        if (!active) return;

        const savedTheme = storedTheme[1];
        const savedLanguage = storedLanguage[1];
        if (savedTheme === "light" || savedTheme === "dark" || savedTheme === "system") {
          setThemeModeState(savedTheme);
        }
        if (savedLanguage === "en" || savedLanguage === "hi" || savedLanguage === "gu") {
          setLanguageState(savedLanguage);
        }
      } catch (error) {
        console.error("Failed to load app settings", error);
      } finally {
        if (active) setReady(true);
      }
    };

    void loadPreferences();
    return () => {
      active = false;
    };
  }, []);

  const setThemeMode = useCallback(async (mode: ThemeMode) => {
    await AsyncStorage.setItem(STORAGE_THEME_KEY, mode);
    setThemeModeState(mode);
  }, []);

  const setLanguage = useCallback(async (nextLanguage: AppLanguage) => {
    await AsyncStorage.setItem(STORAGE_LANG_KEY, nextLanguage);
    setLanguageState(nextLanguage);
  }, []);

  const isDark = themeMode === "dark" || (themeMode === "system" && systemScheme === "dark");
  const colors = isDark ? DarkColors : LightColors;
  const t = useCallback((key: TranslationKey) => translations[language][key], [language]);

  const value = useMemo(
    () => ({
      themeMode,
      isDark,
      colors,
      setThemeMode,
      language,
      setLanguage,
      t,
      ready,
    }),
    [themeMode, isDark, colors, setThemeMode, language, setLanguage, t, ready],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used inside SettingsProvider");
  }
  return context;
}

export function useAppTheme() {
  const { colors, isDark, themeMode, setThemeMode } = useSettings();
  return { colors, isDark, themeMode, setThemeMode };
}

export function useI18n() {
  const { language, setLanguage, t } = useSettings();
  return { language, setLanguage, t };
}
