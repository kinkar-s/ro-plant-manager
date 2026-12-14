import { GlobalMessageHost } from "@/components/ui/GlobalMessageHost";
import { SevaSplashOverlay } from "@/components/ui/SevaSplashOverlay";
import { AuthProvider } from "@/context/AuthContext";
import { SettingsProvider, useAppTheme } from "@/context/SettingsContext";
import { SyncProvider } from "@/context/SyncContext";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useCallback, useState } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";

function AppNavigator() {
  const { isDark, colors } = useAppTheme();

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="users/index" />
        <Stack.Screen name="users/form" />
        <Stack.Screen name="index" />
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="reports/index" />
        <Stack.Screen name="settings/organization" />
        <Stack.Screen name="plants/client-form" />
        <Stack.Screen name="plants/location-form" />
        <Stack.Screen name="plants/plant-form" />
        <Stack.Screen name="plants/[plantId]" />
        <Stack.Screen name="plants/unit-form" />
        <Stack.Screen name="store/item-form" />
        <Stack.Screen name="store/[itemId]" />
        <Stack.Screen name="store/order-parts" />
        <Stack.Screen name="store/order-history" />
        <Stack.Screen name="store/order-detail" />
        <Stack.Screen name="maintenance/log-visit" />
        <Stack.Screen name="maintenance/[maintenanceId]" />
        <Stack.Screen name="knowledge/index" />
        <Stack.Screen name="knowledge/[moduleId]" />
        <Stack.Screen name="knowledge/editor" />
        <Stack.Screen name="knowledge/calculator" />
        <Stack.Screen name="knowledge/calculator-config" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [splashDone, setSplashDone] = useState(false);
  const handleSplashFinish = useCallback(() => setSplashDone(true), []);

  return (
    <SafeAreaProvider>
      <SettingsProvider>
        <AuthProvider>
          <SyncProvider>
            <AppNavigator />
            {!splashDone ? (
              <SevaSplashOverlay onFinish={handleSplashFinish} />
            ) : null}
            <GlobalMessageHost />
          </SyncProvider>
        </AuthProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}
