import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useSettings } from "@/context/SettingsContext";
import { Redirect } from "expo-router";
import { ActivityIndicator, View } from "react-native";

export default function Index() {
  const { session, initializing } = useAuth();
  const { ready } = useSettings();
  const { colors } = useAppTheme();

  if (initializing || !ready) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return <Redirect href={session ? "/(tabs)/home" : "/login"} />;
}
