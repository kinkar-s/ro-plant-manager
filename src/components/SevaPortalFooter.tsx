import { BRAND_ASSETS, BRAND_INFO } from "@/constants/branding";
import { useAppTheme } from "@/context/SettingsContext";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { AppCard } from "@/components/ui/BaseUI";

export function SevaPortalFooter() {
  const { colors } = useAppTheme();
  const appVersion = BRAND_INFO.appVersion;

  return (
    <AppCard style={styles.card}>
      <View style={styles.brandRow}>
        <Image
          source={BRAND_ASSETS.emblemSmall}
          style={styles.logo}
          contentFit="contain"
        />
        <View style={styles.brandText}>
          <Text style={[styles.foundation, { color: colors.text }]}>
            Dada Bhagwan Foundation — RO Seva Portal
          </Text>
          <Text style={[styles.version, { color: colors.textMuted }]}>
            App version {appVersion}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="Visit dadabhagwan.org"
        onPress={() => void Linking.openURL(BRAND_INFO.websiteUrl)}
        style={({ pressed }) => [
          styles.linkRow,
          { opacity: pressed ? 0.7 : 1, borderTopColor: colors.divider },
        ]}
      >
        <Text style={[styles.linkText, { color: "#F59E0B" }]}>
          Visit dadabhagwan.org
        </Text>
        <Ionicons name="open-outline" size={16} color="#F59E0B" />
      </Pressable>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 8 },
  brandRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  logo: { width: 38, height: 38 },
  brandText: { flex: 1 },
  foundation: { fontSize: 13, fontWeight: "800" },
  version: { fontSize: 11, marginTop: 3 },
  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
  },
  linkText: { fontSize: 12, fontWeight: "800" },
});
