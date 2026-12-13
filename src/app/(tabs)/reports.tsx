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
import { seedDefaultStoreParts } from "@/services/inventoryService";
import { confirmAction, showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function AdminMoreScreen() {
  const { session, logout } = useAuth();
  const { colors, themeMode, setThemeMode } = useAppTheme();
  const { language, setLanguage, t } = useI18n();
  const [seedingParts, setSeedingParts] = useState(false);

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

  const handleSeedDefaultParts = () => {
    if (session?.role !== "admin" || seedingParts) return;
    const actor = session;

    confirmAction(
      t("seedDefaultPartsTitle"),
      t("seedDefaultPartsConfirmMessage"),
      t("confirm"),
      t("cancel"),
      async () => {
        setSeedingParts(true);
        try {
          const addedCount = await seedDefaultStoreParts(actor);
          showNotice(
            t("tabStore"),
            addedCount > 0
              ? `${addedCount} ${t("seedPartsAddedSuffix")}`
              : t("seedPartsAlreadyExist"),
            addedCount > 0 ? "success" : "info",
          );
        } finally {
          setSeedingParts(false);
        }
      },
    );
  };

  return (
    <AppScreen>
      <Text style={[styles.title, { color: colors.text }]}>
        {t("tabReports")}
      </Text>

      <AppCard>
        <Text style={[styles.name, { color: colors.text }]}>
          {session?.fullName}
        </Text>
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          {session?.mobileNumber} • {t("roleAdmin")}
        </Text>
      </AppCard>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("actionManageUsers")}
        onPress={() => router.push("/users" as never)}
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      >
        <AppCard style={styles.menuCard}>
          <IconCircle icon="people-outline" variant="soft" size={42} />
          <View style={styles.menuDetails}>
            <Text style={[styles.menuTitle, { color: colors.text }]}>
              {t("actionManageUsers")}
            </Text>
            <Text style={[styles.menuSubtitle, { color: colors.textMuted }]}>
              {t("userMgmtSubtitle")}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </AppCard>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("actionReports")}
        onPress={() => router.push("/reports" as never)}
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      >
        <AppCard style={styles.menuCard}>
          <IconCircle icon="document-text-outline" variant="soft" size={42} />
          <View style={styles.menuDetails}>
            <Text style={[styles.menuTitle, { color: colors.text }]}>
              {t("actionReports")}
            </Text>
            <Text style={[styles.menuSubtitle, { color: colors.textMuted }]}>
              {t("reportsSubtitle")}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </AppCard>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("orgSettingsTitle")}
        onPress={() => router.push("/settings/organization" as never)}
        style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
      >
        <AppCard style={styles.menuCard}>
          <IconCircle icon="business-outline" variant="soft" size={42} />
          <View style={styles.menuDetails}>
            <Text style={[styles.menuTitle, { color: colors.text }]}>
              {t("orgSettingsTitle")}
            </Text>
            <Text style={[styles.menuSubtitle, { color: colors.textMuted }]}>
              {t("orgSettingsSubtitle")}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
        </AppCard>
      </Pressable>

      {session?.role === "admin" ? (
        <AppCard>
          <Text style={[styles.label, { color: colors.text }]}>
            {t("seedDefaultPartsTitle")}
          </Text>
          <Text
            style={{
              color: colors.textMuted,
              fontSize: 13,
              marginBottom: 12,
            }}
          >
            {t("seedDefaultPartsDescription")}
          </Text>
          <AppButton
            label={t("seedDefaultPartsButton")}
            variant="outline"
            loading={seedingParts}
            onPress={handleSeedDefaultParts}
          />
        </AppCard>
      ) : null}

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
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: "800", marginBottom: 14 },
  name: { fontSize: 18, fontWeight: "800" },
  meta: { fontSize: 13, marginTop: 4 },
  label: { fontSize: 14, fontWeight: "800", marginBottom: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  menuCard: { flexDirection: "row", alignItems: "center", gap: 12 },
  menuDetails: { flex: 1 },
  menuTitle: { fontSize: 15, fontWeight: "800" },
  menuSubtitle: { fontSize: 12, marginTop: 2 },
});
