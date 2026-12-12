import { AppCard, AppScreen } from "@/components/ui/BaseUI";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { StyleSheet, Text } from "react-native";

export default function MaintenanceScreen() {
  const { colors } = useAppTheme();
  const { t } = useI18n();

  return (
    <AppScreen>
      <Text style={[styles.title, { color: colors.text }]}>{t("tabMaintenance")}</Text>
      <AppCard>
        <Text style={[styles.message, { color: colors.textMuted }]}>
          {t("comingNextPhase")}
        </Text>
      </AppCard>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontWeight: "800", marginBottom: 14 },
  message: { fontSize: 14, lineHeight: 21 },
});