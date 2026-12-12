import {
    AppCard,
    AppScreen,
    HeroBanner,
    IconCircle,
    StatusPill,
} from "@/components/ui/BaseUI";
import { TranslationKey } from "@/constants/i18n/en";
import { getCardShadow } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

export default function HomeScreen() {
  const { session, isOnline } = useAuth();
  const { colors, isDark } = useAppTheme();
  const { t } = useI18n();

  if (!session) return null;

  const roleLabel =
    session.role === "admin"
      ? t("roleAdmin")
      : session.role === "store_manager"
        ? t("roleStoreManager")
        : t("roleWorker");

  const kpis: {
    label: TranslationKey;
    value: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[] =
    session.role === "admin"
      ? [
          { label: "activePlants", value: "00", icon: "water-outline" },
          { label: "activeUsers", value: "01", icon: "people-outline" },
          { label: "lowStockParts", value: "00", icon: "cube-outline" },
          { label: "todayVisits", value: "00", icon: "clipboard-outline" },
        ]
      : session.role === "store_manager"
        ? [
            { label: "totalParts", value: "00", icon: "cube-outline" },
            {
              label: "lowStockParts",
              value: "00",
              icon: "alert-circle-outline",
            },
            { label: "outOfStock", value: "00", icon: "close-circle-outline" },
            {
              label: "todayVisits",
              value: "00",
              icon: "swap-vertical-outline",
            },
          ]
        : [
            {
              label: "assignedPlants",
              value: String(session.assignedPlantIds.length).padStart(2, "0"),
              icon: "water-outline",
            },
            {
              label: "todayVisits",
              value: "00",
              icon: "checkmark-done-outline",
            },
            { label: "pendingVisits", value: "00", icon: "time-outline" },
            { label: "pendingSync", value: "00", icon: "cloud-upload-outline" },
          ];

  const quickActions: {
    label: TranslationKey;
    icon: keyof typeof Ionicons.glyphMap;
    route: string;
  }[] =
    session.role === "admin"
      ? [
          {
            label: "actionAddPlant",
            icon: "add-circle-outline",
            route: "/(tabs)/plants",
          },
          {
            label: "actionManageUsers",
            icon: "people-outline",
            route: "/users",
          },
          { label: "tabStore", icon: "cube-outline", route: "/(tabs)/store" },
          {
            label: "actionLogVisit",
            icon: "clipboard-outline",
            route: "/(tabs)/maintenance",
          },
        ]
      : session.role === "store_manager"
        ? [
            {
              label: "actionAddStock",
              icon: "add-circle-outline",
              route: "/(tabs)/store",
            },
            {
              label: "actionStockHistory",
              icon: "time-outline",
              route: "/(tabs)/store",
            },
          ]
        : [
            {
              label: "actionLogVisit",
              icon: "construct-outline",
              route: "/(tabs)/maintenance",
            },
            {
              label: "tabMyPlants",
              icon: "water-outline",
              route: "/(tabs)/plants",
            },
          ];

  return (
    <AppScreen>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrow, { color: colors.textMuted }]}>
            {t("appName").toUpperCase()}
          </Text>
          <Text style={[styles.greeting, { color: colors.text }]}>
            {t("welcomeBack")}, {session.fullName}
          </Text>
          <View style={styles.subRow}>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              {roleLabel}
            </Text>
            <StatusPill
              label={isOnline ? t("online") : t("offline")}
              tone={isOnline ? "success" : "warning"}
            />
          </View>
        </View>

        <View style={styles.topIcons}>
          <IconCircle icon="notifications-outline" variant="soft" />
          <IconCircle
            icon="person-outline"
            variant="solid"
            onPress={() =>
              router.push(
                (session.role === "admin"
                  ? "/(tabs)/reports"
                  : "/(tabs)/profile") as never,
              )
            }
          />
        </View>
      </View>

      {/* Blue Water Hero Banner */}
      <HeroBanner
        eyebrow={t("systemOverview")}
        title={t("plantOperations")}
        subtitle={t("plantOpsSubtitle")}
      />

      {/* 2x2 KPI Grid */}
      <View style={styles.grid}>
        {kpis.map((item) => (
          <AppCard key={item.label} style={styles.kpiCard}>
            <Ionicons name={item.icon} size={20} color={colors.primary} />
            <Text style={[styles.kpiValue, { color: colors.text }]}>
              {item.value}
            </Text>
            <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
              {t(item.label)}
            </Text>
          </AppCard>
        ))}
      </View>

      {/* Quick Actions */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        {t("quickActions")}
      </Text>
      <View style={styles.grid}>
        {quickActions.map((act) => (
          <Pressable
            key={act.label}
            onPress={() => router.push(act.route as never)}
            style={({ pressed }) => [
              styles.actionTile,
              {
                backgroundColor: pressed ? colors.primarySoft : colors.surface,
              },
              getCardShadow(colors, isDark),
            ]}
          >
            <Ionicons name={act.icon} size={22} color={colors.primary} />
            <Text style={[styles.actionLabel, { color: colors.text }]}>
              {t(act.label)}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Recent Activities */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        {t("recentActivities")}
      </Text>
      <AppCard>
        <Text style={{ color: colors.textMuted, fontSize: 13 }}>
          {t("noRecentActivity")}
        </Text>
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
    gap: 10,
  },
  eyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 0.7 },
  greeting: { fontSize: 22, fontWeight: "800", marginTop: 2 },
  subRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  topIcons: { flexDirection: "row", gap: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  kpiCard: { width: "48%", marginBottom: 0, paddingVertical: 14 },
  kpiValue: { fontSize: 26, fontWeight: "800", marginTop: 10 },
  kpiLabel: { fontSize: 12, fontWeight: "600", marginTop: 4 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginTop: 20,
    marginBottom: 10,
  },
  actionTile: {
    width: "48%",
    borderRadius: 16,
    padding: 16,
  },
  actionLabel: { fontSize: 14, fontWeight: "700", marginTop: 10 },
});
