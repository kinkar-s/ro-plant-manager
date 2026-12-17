import {
  AppCard,
  CompactKpiCard,
  HeroBanner,
  IconCircle,
  QuickActionCard,
  StatusPill,
} from "@/components/ui/BaseUI";
import { TranslationKey } from "@/constants/i18n/en";
import { CardAccentName, getCardAccents } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { useSync } from "@/context/SyncContext";
import {
  DashboardSnapshot,
  loadDashboardSnapshot,
  RecentFeedItem,
} from "@/services/dashboardService";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { Image } from "expo-image";
import { BRAND_ASSETS } from "@/constants/branding";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const EMPTY_SNAPSHOT: DashboardSnapshot = {
  activePlants: 0,
  activeStaff: 0,
  lowStockParts: 0,
  todayVisits: 0,
  totalParts: 0,
  outOfStockParts: 0,
  todayStockMoves: 0,
  assignedPlants: 0,
  pendingUnitsToday: 0,
  duePlantsCount: 0,
  dueTomorrowCount: 0,
  recentFeed: [],
};

export default function HomeScreen() {
  const { session, isOnline } = useAuth();
  const { colors, isDark } = useAppTheme();
  const { t } = useI18n();
  const { pendingQueue, pendingCount } = useSync();

  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(EMPTY_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!session) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const data = await loadDashboardSnapshot(
          session,
          pendingQueue,
          isOnline,
        );
        setSnapshot(data);
      } catch {
        // Keep last loaded values on transient hiccup
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [session, pendingQueue, isOnline],
  );

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  if (!session) return null;

  const accents = getCardAccents(isDark);

  const roleLabel =
    session.role === "admin"
      ? t("roleAdmin")
      : session.role === "store_manager"
        ? t("roleStoreManager")
        : t("roleWorker");

  const pad = (n: number) => String(n).padStart(2, "0");

  const kpis: {
    key: string;
    label: TranslationKey;
    value: string;
    icon: keyof typeof Ionicons.glyphMap;
    accent: CardAccentName;
    alertFlag?: boolean;
    onPress: () => void;
  }[] =
    session.role === "admin"
      ? [
          {
            key: "plants",
            label: "activePlants",
            value: pad(snapshot.activePlants),
            icon: "water-outline",
            accent: "blue",
            onPress: () => router.push("/(tabs)/plants" as never),
          },
          {
            key: "staff",
            label: "activeUsers",
            value: pad(snapshot.activeStaff),
            icon: "people-outline",
            accent: "teal",
            onPress: () => router.push("/users" as never),
          },
          {
            key: "lowStock",
            label: "lowStockParts",
            value: pad(snapshot.lowStockParts),
            icon:
              snapshot.lowStockParts > 0
                ? "alert-circle-outline"
                : "cube-outline",
            accent: snapshot.lowStockParts > 0 ? "rose" : "amber",
            alertFlag: snapshot.lowStockParts > 0,
            onPress: () =>
              router.push({
                pathname: "/(tabs)/store",
                params: snapshot.lowStockParts > 0 ? { filter: "alert" } : {},
              } as never),
          },
          {
            key: "visits",
            label: "todayVisits",
            value: pad(snapshot.todayVisits),
            icon: "clipboard-outline",
            accent: "emerald",
            onPress: () =>
              router.push({
                pathname: "/(tabs)/maintenance",
                params: { tab: "history" },
              } as never),
          },
        ]
      : session.role === "store_manager"
        ? [
            {
              key: "totalParts",
              label: "totalParts",
              value: pad(snapshot.totalParts),
              icon: "cube-outline",
              accent: "blue",
              onPress: () => router.push("/(tabs)/store" as never),
            },
            {
              key: "lowStock",
              label: "lowStockParts",
              value: pad(snapshot.lowStockParts),
              icon: "alert-circle-outline",
              accent: "amber",
              alertFlag: snapshot.lowStockParts > 0,
              onPress: () =>
                router.push({
                  pathname: "/(tabs)/store",
                  params: { filter: "alert" },
                } as never),
            },
            {
              key: "outStock",
              label: "outOfStock",
              value: pad(snapshot.outOfStockParts),
              icon: "close-circle-outline",
              accent: "rose",
              alertFlag: snapshot.outOfStockParts > 0,
              onPress: () =>
                router.push({
                  pathname: "/(tabs)/store",
                  params: { filter: "out" },
                } as never),
            },
            {
              key: "moves",
              label: "actionStockHistory",
              value: pad(snapshot.todayStockMoves),
              icon: "swap-vertical-outline",
              accent: "emerald",
              onPress: () => router.push("/(tabs)/store" as never),
            },
          ]
        : [
            {
              key: "myPlants",
              label: "assignedPlants",
              value: pad(snapshot.assignedPlants),
              icon: "water-outline",
              accent: "blue",
              onPress: () => router.push("/(tabs)/plants" as never),
            },
            {
              key: "todayVisits",
              label: "todayVisits",
              value: pad(snapshot.todayVisits),
              icon: "checkmark-done-outline",
              accent: "emerald",
              onPress: () =>
                router.push({
                  pathname: "/(tabs)/maintenance",
                  params: { tab: "history" },
                } as never),
            },
            {
              key: "pendingUnits",
              label: "pendingVisits",
              value: pad(snapshot.pendingUnitsToday),
              icon: "time-outline",
              accent: "amber",
              alertFlag: snapshot.pendingUnitsToday > 0,
              onPress: () => router.push("/(tabs)/maintenance" as never),
            },
            {
              key: "pendingSync",
              label: "pendingSync",
              value: pad(pendingCount),
              icon: "cloud-upload-outline",
              accent: pendingCount > 0 ? "rose" : "teal",
              alertFlag: pendingCount > 0,
              onPress: () => router.push("/(tabs)/maintenance" as never),
            },
          ];

  const quickActions: {
    label: TranslationKey;
    subtitle: TranslationKey;
    icon: keyof typeof Ionicons.glyphMap;
    accent: CardAccentName;
    route: string;
  }[] =
    session.role === "admin"
      ? [
          {
            label: "actionLogVisit",
            subtitle: "subLogVisit",
            icon: "construct-outline",
            accent: "emerald",
            route: "/(tabs)/maintenance",
          },
          {
            label: "actionAddPlant",
            subtitle: "subAddPlant",
            icon: "water-outline",
            accent: "blue",
            route: "/plants/plant-form",
          },
          {
            label: "actionManageUsers",
            subtitle: "subManageUsers",
            icon: "people-outline",
            accent: "teal",
            route: "/users",
          },
          {
            label: "tabStore",
            subtitle: "subStore",
            icon: "cube-outline",
            accent: "amber",
            route: "/(tabs)/store",
          },
          {
            label: "trainingHubTitle",
            subtitle: "trainingHubSubtitle",
            icon: "book-outline",
            accent: "indigo",
            route: "/knowledge",
          },
        ]
      : session.role === "store_manager"
        ? [
            {
              label: "actionAddStock",
              subtitle: "subAddStock",
              icon: "add-circle-outline",
              accent: "blue",
              route: "/(tabs)/store",
            },
            {
              label: "actionStockHistory",
              subtitle: "subStockHistory",
              icon: "time-outline",
              accent: "teal",
              route: "/(tabs)/store",
            },
            {
              label: "trainingHubTitle",
              subtitle: "trainingHubSubtitle",
              icon: "book-outline",
              accent: "indigo",
              route: "/knowledge",
            },
          ]
        : [
            {
              label: "actionLogVisit",
              subtitle: "subLogVisit",
              icon: "construct-outline",
              accent: "emerald",
              route: "/(tabs)/maintenance",
            },
            {
              label: "tabMyPlants",
              subtitle: "subMyPlants",
              icon: "water-outline",
              accent: "blue",
              route: "/(tabs)/plants",
            },
            {
              label: "trainingHubTitle",
              subtitle: "trainingHubSubtitle",
              icon: "book-outline",
              accent: "indigo",
              route: "/knowledge",
            },
          ];

  const formatTime = (ms: number) => {
    if (!ms) return "";
    const d = new Date(ms);
    const today = new Date();
    const isSameDay =
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear();

    return isSameDay
      ? d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
      : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
  };

  const renderActivityIcon = (item: RecentFeedItem) => {
    if (item.kind === "visit") {
      return {
        icon: "construct-outline" as const,
        bg: accents.emerald.badgeBg,
        color: accents.emerald.iconBg,
      };
    }
    if (item.kind === "stock") {
      return {
        icon: "cube-outline" as const,
        bg: accents.amber.badgeBg,
        color: accents.amber.iconBg,
      };
    }
    return {
      icon: "pulse-outline" as const,
      bg: accents.blue.badgeBg,
      color: accents.blue.iconBg,
    };
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
            tintColor={colors.primary}
          />
        }
      >
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.headerIdentity}>
            <View style={styles.emblemBadge}>
              <Image
                source={BRAND_ASSETS.emblemSmall}
                style={{ width: 32, height: 32 }}
                contentFit="contain"
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.eyebrow, { color: colors.textMuted }]}>
                DADA BHAGWAN FOUNDATION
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
          </View>

          <View style={styles.topIcons}>
            <IconCircle
              icon="notifications-outline"
              variant="soft"
              onPress={() =>
                router.push(
                  (session.role === "admin"
                    ? "/(tabs)/store"
                    : "/(tabs)/maintenance") as never,
                )
              }
            />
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

        {/* Compact Horizontal 2x2 KPI Grid */}
        <View style={styles.kpiGrid}>
          {kpis.map((item) => (
            <CompactKpiCard
              key={item.key}
              label={t(item.label)}
              value={loading ? "--" : item.value}
              icon={item.icon}
              accent={item.accent}
              alertFlag={item.alertFlag}
              onPress={item.onPress}
            />
          ))}
        </View>

        {/* Red-Flag Low Stock Alert Strip for Admin / Store Manager */}
        {(session.role === "admin" || session.role === "store_manager") &&
        snapshot.lowStockParts > 0 ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/(tabs)/store",
                params: { filter: "alert" },
              } as never)
            }
            style={[
              styles.alertStrip,
              {
                backgroundColor: accents.rose.cardBg,
                borderColor: accents.rose.iconBg,
              },
            ]}
          >
            <Ionicons name="flag" size={16} color={accents.rose.iconBg} />
            <Text
              style={{
                flex: 1,
                color: accents.rose.valueColor,
                fontSize: 12.5,
                fontWeight: "800",
              }}
            >
              {snapshot.lowStockParts} {t("lowStockParts")} •{" "}
              {t("alertLowStockNote")}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={accents.rose.iconBg}
            />
          </Pressable>
        ) : null}

        {snapshot.duePlantsCount > 0 ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/(tabs)/maintenance",
                params: { tab: "units" },
              } as never)
            }
            style={[
              styles.alertStrip,
              {
                backgroundColor: accents.rose.cardBg,
                borderColor: accents.rose.iconBg,
              },
            ]}
          >
            <Ionicons name="flag" size={16} color={accents.rose.iconBg} />
            <Text
              style={{
                flex: 1,
                color: accents.rose.valueColor,
                fontSize: 12.5,
                fontWeight: "800",
              }}
            >
              {t("duePlantsAlertStrip").replace(
                "{count}",
                String(snapshot.duePlantsCount),
              )}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={16}
              color={accents.rose.iconBg}
            />
          </Pressable>
        ) : null}

        {/* Upgraded Quick Actions Module Launchers */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t("quickActions")}
        </Text>
        <View>
          {quickActions.map((act) => (
            <QuickActionCard
              key={act.label}
              title={t(act.label)}
              subtitle={t(act.subtitle)}
              icon={act.icon}
              accent={act.accent}
              onPress={() => router.push(act.route as never)}
            />
          ))}
        </View>

        {/* Live Recent Activities Feed */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t("recentActivities")}
        </Text>
        <AppCard style={{ paddingVertical: 6 }}>
          {loading ? (
            <ActivityIndicator
              color={colors.primary}
              style={{ marginVertical: 16 }}
            />
          ) : snapshot.recentFeed.length === 0 ? (
            <Text
              style={{
                color: colors.textMuted,
                fontSize: 13,
                paddingVertical: 10,
              }}
            >
              {t("noRecentActivity")}
            </Text>
          ) : (
            snapshot.recentFeed.map((item, idx) => {
              const styleMeta = renderActivityIcon(item);
              const isLast = idx === snapshot.recentFeed.length - 1;
              return (
                <Pressable
                  key={item.id}
                  disabled={!item.route}
                  onPress={() =>
                    item.route ? router.push(item.route as never) : undefined
                  }
                  style={[
                    styles.feedRow,
                    !isLast && {
                      borderBottomWidth: 1,
                      borderBottomColor: colors.divider,
                    },
                  ]}
                >
                  <View
                    style={[styles.feedIcon, { backgroundColor: styleMeta.bg }]}
                  >
                    <Ionicons
                      name={styleMeta.icon}
                      size={17}
                      color={styleMeta.color}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.feedTitle, { color: colors.text }]}
                      numberOfLines={1}
                    >
                      {item.title}
                    </Text>
                    <Text
                      style={[styles.feedSub, { color: colors.textMuted }]}
                      numberOfLines={2}
                    >
                      {item.subtitle}
                    </Text>
                    <Text
                      style={[styles.feedActor, { color: colors.textMuted }]}
                    >
                      {item.actorName}
                    </Text>
                  </View>
                  <Text style={[styles.feedTime, { color: colors.textMuted }]}>
                    {formatTime(item.timestampMs)}
                  </Text>
                </Pressable>
              );
            })
          )}
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    gap: 10,
  },
  headerIdentity: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  emblemBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#0F2C59",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.4)",
  },
  eyebrow: { fontSize: 11, fontWeight: "700", letterSpacing: 0.7 },
  greeting: { fontSize: 21, fontWeight: "800", marginTop: 2 },
  subRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 },
  topIcons: { flexDirection: "row", gap: 8 },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  alertStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginTop: 18,
    marginBottom: 10,
  },
  feedRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingVertical: 10,
  },
  feedIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  feedTitle: { fontSize: 13.5, fontWeight: "800" },
  feedSub: { fontSize: 12, marginTop: 2 },
  feedActor: { fontSize: 11, marginTop: 3, fontWeight: "600" },
  feedTime: { fontSize: 11, fontWeight: "700", marginTop: 2 },
});
