import {
    AppButton,
    AppCard,
    AppScreen,
    IconCircle,
    SelectChip,
} from "@/components/ui/BaseUI";
import { LANGUAGES } from "@/constants/i18n";
import type { ThemeMode } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { confirmAction } from "@/utils/alerts";
import { SevaPortalFooter } from "@/components/SevaPortalFooter";

export default function ProfileScreen() {
  const { session, logout } = useAuth();
  const { colors, themeMode, setThemeMode } = useAppTheme();
  const { language, setLanguage, t } = useI18n();

  if (!session) return null;

  const themes: { mode: ThemeMode; label: string }[] = [
    { mode: "light", label: t("themeLight") },
    { mode: "dark", label: t("themeDark") },
    { mode: "system", label: t("themeSystem") },
  ];

  const handleLogout = () => {
    confirmAction(
      t("logoutConfirmTitle"),
      t("logoutConfirmMsg"),
      t("logoutButton"),
      t("cancel"),
      async () => {
        await logout();
        router.replace("/login");
      },
    );
  };

  return (
    <AppScreen>
      <Text style={[styles.title, { color: colors.text }]}>
        {t("myProfile")}
      </Text>

      <AppCard>
        <Text style={[styles.name, { color: colors.text }]}>
          {session.fullName}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          {session.mobileNumber} •{" "}
          {session.role.replace("_", " ").toUpperCase()}
        </Text>
      </AppCard>

      <Pressable
        onPress={() => router.push("/knowledge" as never)}
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      >
        <AppCard style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <IconCircle icon="school-outline" variant="soft" size={42} />
          <View style={{ flex: 1 }}>
            <Text
              style={{ color: colors.text, fontSize: 15, fontWeight: "800" }}
            >
              {t("trainingHubTitle")}
            </Text>
            <Text
              style={{
                color: colors.textMuted,
                fontSize: 12,
                marginTop: 2,
              }}
            >
              {t("trainingHubSubtitle")}
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={20}
            color={colors.textMuted}
          />
        </AppCard>
      </Pressable>

      <AppCard>
        <Text style={[styles.label, { color: colors.text }]}>
          {t("languageLabel")}
        </Text>
        <View style={styles.row}>
          {LANGUAGES.map((item) => (
            <SelectChip
              key={item.code}
              label={item.nativeLabel}
              selected={language === item.code}
              onPress={() => void setLanguage(item.code)}
            />
          ))}
        </View>
      </AppCard>

      <AppCard>
        <Text style={[styles.label, { color: colors.text }]}>
          {t("themeLabel")}
        </Text>
        <View style={styles.row}>
          {themes.map((item) => (
            <SelectChip
              key={item.mode}
              label={item.label}
              selected={themeMode === item.mode}
              onPress={() => void setThemeMode(item.mode)}
            />
          ))}
        </View>
      </AppCard>

      <AppButton
        label={t("logoutButton")}
        variant="danger"
        onPress={handleLogout}
      />

      <SevaPortalFooter />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: "800", marginBottom: 14 },
  name: { fontSize: 18, fontWeight: "800" },
  meta: { fontSize: 13, marginTop: 4 },
  label: { fontSize: 14, fontWeight: "800", marginBottom: 10 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
