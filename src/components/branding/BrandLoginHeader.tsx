import { SelectChip } from "@/components/ui/BaseUI";
import { BRAND_ASSETS, BRAND_INFO } from "@/constants/branding";
import { LANGUAGES } from "@/constants/i18n";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { triggerTapHaptic } from "@/utils/haptics";
import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";

export function BrandLoginHeader() {
  const { colors, isDark } = useAppTheme();
  const { language, setLanguage, t } = useI18n();

  return (
    <View style={styles.wrap}>
      {/* Emblem Badge */}
      <View
        style={[
          styles.emblemRing,
          {
            backgroundColor: isDark ? "#0F2C59" : "#EAF3FC",
            borderColor: isDark
              ? "rgba(245, 158, 11, 0.45)"
              : "rgba(19, 108, 184, 0.25)",
          },
        ]}
      >
        <Image
          source={BRAND_ASSETS.emblem}
          style={styles.emblem}
          contentFit="contain"
        />
      </View>

      {/* Subtle Devotional Greeting */}
      <Text style={[styles.greeting, { color: colors.sevaGold }]}>
        {t("jaiSachchidanand")}
      </Text>

      <Text style={[styles.foundation, { color: colors.text }]}>
        {BRAND_INFO.foundationName.toUpperCase()}
      </Text>
      <Text style={[styles.appSub, { color: colors.textMuted }]}>
        {BRAND_INFO.shortSubtitle}
      </Text>

      {/* One-Tap Language Switcher right on Login */}
      <View style={styles.langBlock}>
        <Text style={[styles.langLabel, { color: colors.textMuted }]}>
          {t("selectLanguageLabel")}
        </Text>
        <View style={styles.langRow}>
          {LANGUAGES.map((item) => (
            <SelectChip
              key={item.code}
              label={item.nativeLabel}
              selected={language === item.code}
              onPress={() => {
                triggerTapHaptic();
                void setLanguage(item.code);
              }}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    marginBottom: 18,
  },
  emblemRing: {
    width: 106,
    height: 106,
    borderRadius: 28,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  emblem: {
    width: 84,
    height: 84,
  },
  greeting: {
    fontSize: 13.5,
    fontWeight: "800",
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  foundation: {
    fontSize: 17,
    fontWeight: "900",
    letterSpacing: 0.9,
    textAlign: "center",
  },
  appSub: {
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginTop: 3,
  },
  langBlock: {
    alignItems: "center",
    marginTop: 14,
  },
  langLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 7,
  },
  langRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
  },
});
