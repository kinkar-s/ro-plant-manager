import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, Tabs } from "expo-router";

export default function TabsLayout() {
  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  if (!session) return <Redirect href="/login" />;

  const role = session.role;
  const iconTint = (color: unknown) => (typeof color === "string" ? color : colors.text);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          height: 64,
          paddingBottom: 8,
          paddingTop: 6,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "700" },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t("tabHome"),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="home-outline" size={size} color={iconTint(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="plants"
        options={{
          title: role === "worker" ? t("tabMyPlants") : t("tabPlants"),
          href: role === "store_manager" ? null : undefined,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="water-outline" size={size} color={iconTint(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="store"
        options={{
          title: t("tabStore"),
          href: role === "worker" ? null : undefined,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="cube-outline" size={size} color={iconTint(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="maintenance"
        options={{
          title: t("tabMaintenance"),
          href: role === "store_manager" ? null : undefined,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="construct-outline" size={size} color={iconTint(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: t("tabReports"),
          href: role === "admin" ? undefined : null,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="grid-outline" size={size} color={iconTint(color)} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("tabProfile"),
          href: role === "admin" ? null : undefined,
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person-outline" size={size} color={iconTint(color)} />
          ),
        }}
      />
    </Tabs>
  );
}
