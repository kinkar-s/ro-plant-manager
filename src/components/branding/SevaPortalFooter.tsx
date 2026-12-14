import { AppCard } from "@/components/ui/BaseUI";
import { BRAND_ASSETS, BRAND_INFO } from "@/constants/branding";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { triggerTapHaptic } from "@/utils/haptics";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";

export function SevaPortalFooter({ compact = false }: { compact?: boolean }) {
  const { colors, isDark } = useAppTheme();
  const { t } = useI18n();

  const handleOpenWebsite = () => {
    triggerTapHaptic();
    void Linking.openURL(BRAND_INFO.websiteUrl).catch(() => {});
  };

  if (compact) {
    return (
      <Pressable
        onPress={handleOpenWebsite}
        style={({ pressed }) => [
          styles.compactWrap,
          { opacity: pressed ? 0.7 : 1 },
        ]}
      >
        <Text style={[styles.compactText, { color: colors.textMuted }]}>
          {t("jaiSachchidanand")} • {BRAND_INFO.websiteLabel}
        </Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={handleOpenWebsite}
      style={({ pressed }) => ({ opacity: pressed ? 0.82 : 1, marginTop: 8 })}
    >
      <AppCard style={styles.card}>
        <View
          style={[
            styles.logoBadge,
            {
              backgroundColor: isDark ? "#0F2C59" : "#EAF3FC",
              borderColor: isDark
                ? "rgba(245, 158, 11, 0.4)"
                : "rgba(19, 108, 184, 0.2)",
            },
          ]}
        >
          <Image
            source={BRAND_ASSETS.emblemSmall}
            style={styles.logo}
            contentFit="contain"
          />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={[styles.greeting, { color: colors.sevaGold }]}>
            {t("jaiSachchidanand")}
          </Text>
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={1}
          >
            {t("sevaPortalTitle")}
          </Text>
          <Text style={[styles.linkText, { color: colors.primary }]}>
            {t("visitWebsiteBtn")} • v{BRAND_INFO.appVersion}
          </Text>
        </View>

        <Ionicons name="open-outline" size={18} color={colors.primary} />
      </AppCard>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  compactWrap: {
    alignItems: "center",
    paddingVertical: 14,
  },
  compactText: {
    fontSize: 12,
    fontWeight: "600",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
  },
  logoBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  logo: { width: 32, height: 32 },
  greeting: { fontSize: 11, fontWeight: "800", letterSpacing: 0.4 },
  title: { fontSize: 13.5, fontWeight: "800", marginTop: 1 },
  linkText: { fontSize: 12, fontWeight: "700", marginTop: 2 },
});
