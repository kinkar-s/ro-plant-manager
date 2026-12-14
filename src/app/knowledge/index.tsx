import {
    AppCard,
    IconCircle,
    SelectChip,
    StatusPill,
} from "@/components/ui/BaseUI";
import { LANGUAGES } from "@/constants/i18n";
import { getCardAccents } from "@/constants/theme";
import { getLocalizedText } from "@/constants/trainingGuideData";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    getCompletedTrainingModuleIds,
    getMergedTrainingModules,
} from "@/services/trainingService";
import { TrainingModule } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function moduleMatchesQuery(mod: TrainingModule, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  const checkLoc = (loc?: { en: string; hi: string; gu: string }) => {
    if (!loc) return false;
    return (
      loc.en.toLowerCase().includes(q) ||
      loc.hi.toLowerCase().includes(q) ||
      loc.gu.toLowerCase().includes(q)
    );
  };

  if (
    checkLoc(mod.title) ||
    checkLoc(mod.subtitle) ||
    checkLoc(mod.badgeLabel)
  ) {
    return true;
  }

  for (const sec of mod.sections) {
    if (checkLoc(sec.title)) return true;
    for (const block of sec.blocks) {
      if (block.type === "text") {
        if (checkLoc(block.heading) || checkLoc(block.body)) return true;
      } else if (block.type === "callout") {
        if (checkLoc(block.title) || checkLoc(block.body)) return true;
      } else if (block.type === "bullets") {
        if (checkLoc(block.heading) || block.items.some((i) => checkLoc(i))) {
          return true;
        }
      } else if (block.type === "steps") {
        if (
          checkLoc(block.heading) ||
          block.steps.some((s) => checkLoc(s.title) || checkLoc(s.detail))
        ) {
          return true;
        }
      } else if (block.type === "kv") {
        if (
          checkLoc(block.heading) ||
          block.rows.some((r) => checkLoc(r.key) || checkLoc(r.value))
        ) {
          return true;
        }
      } else if (block.type === "logsheet") {
        if (checkLoc(block.title) || checkLoc(block.description)) return true;
      }
    }
  }

  return false;
}

export default function TrainingHubScreen() {
  const { session, isOnline } = useAuth();
  const { colors, isDark } = useAppTheme();
  const { language, setLanguage, t } = useI18n();

  const isAdmin = session?.role === "admin";
  const accents = getCardAccents(isDark);

  const [modules, setModules] = useState<TrainingModule[]>([]);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!session) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const [mods, doneIds] = await Promise.all([
          getMergedTrainingModules(isOnline),
          getCompletedTrainingModuleIds(session.userId, isOnline),
        ]);
        setModules(mods);
        setCompletedIds(doneIds);
      } catch {
        showNotice(t("trainingHubTitle"), t("errNetworkLogin"), "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [session, isOnline, t],
  );

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  const filteredModules = useMemo(
    () => modules.filter((m) => moduleMatchesQuery(m, search)),
    [modules, search],
  );

  const completedCount = useMemo(
    () => modules.filter((m) => completedIds.includes(m.moduleId)).length,
    [modules, completedIds],
  );

  const progressPct =
    modules.length > 0
      ? Math.round((completedCount / modules.length) * 100)
      : 0;

  if (!session) return <Redirect href="/login" />;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/home" as never);
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("trainingHubTitle")}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {t("trainingHubSubtitle")}
            </Text>
          </View>
          {isAdmin ? (
            <Pressable
              onPress={() => router.push("/knowledge/editor" as never)}
              style={[styles.addTopicBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={styles.addTopicText}>
                {t("addTrainingModuleBtn")}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* 2-Part Top Switcher: Training Guide | LCM Calculator */}
        <View
          style={[
            styles.modeBar,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={[styles.modePill, { backgroundColor: colors.primary }]}>
            <Ionicons name="book-outline" size={16} color="#FFFFFF" />
            <Text style={[styles.modeText, { color: "#FFFFFF" }]}>
              {t("tabTrainingGuide")}
            </Text>
          </View>

          <Pressable
            onPress={() => router.push("/knowledge/calculator" as never)}
            style={styles.modePill}
          >
            <Ionicons
              name="calculator-outline"
              size={16}
              color={colors.primary}
            />
            <Text style={[styles.modeText, { color: colors.text }]}>
              {t("tabLcmCalculator")}
            </Text>
          </Pressable>
        </View>

        {/* Quick Inline Language Toggle (EN | हिंदी | ગુજરાતી) */}
        <View style={styles.langRow}>
          {LANGUAGES.map((item) => (
            <SelectChip
              key={item.code}
              label={item.nativeLabel}
              selected={language === item.code}
              onPress={() => void setLanguage(item.code)}
            />
          ))}
        </View>

        {/* Progress Card */}
        <AppCard style={styles.progressCard}>
          <View style={styles.rowBetween}>
            <View>
              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("modulesCompleted")}
              </Text>
              <Text style={[styles.progressCount, { color: colors.primary }]}>
                {completedCount} / {modules.length}{" "}
                <Text style={{ fontSize: 13, color: colors.textMuted }}>
                  ({progressPct}%)
                </Text>
              </Text>
            </View>
            <StatusPill
              label={isOnline ? t("online") : t("offline")}
              tone={isOnline ? "success" : "warning"}
            />
          </View>

          <View
            style={[
              styles.progressTrack,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor: colors.success,
                  width: `${progressPct}%`,
                },
              ]}
            />
          </View>
        </AppCard>

        {/* Emergency Quick-Jump Strip */}
        <View style={styles.quickRow}>
          <Pressable
            onPress={() => router.push("/knowledge/mod_8" as never)}
            style={[
              styles.quickPill,
              {
                backgroundColor: accents.rose.cardBg,
                borderColor: accents.rose.border,
              },
            ]}
          >
            <View
              style={[
                styles.quickIconBox,
                { backgroundColor: accents.rose.iconBg },
              ]}
            >
              <Ionicons name="medkit-outline" size={16} color="#FFFFFF" />
            </View>
            <Text
              style={[styles.quickLabel, { color: accents.rose.valueColor }]}
              numberOfLines={1}
            >
              {t("quickFaultsJump")}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => router.push("/knowledge/mod_9" as never)}
            style={[
              styles.quickPill,
              {
                backgroundColor: accents.emerald.cardBg,
                borderColor: accents.emerald.border,
              },
            ]}
          >
            <View
              style={[
                styles.quickIconBox,
                { backgroundColor: accents.emerald.iconBg },
              ]}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={16}
                color="#FFFFFF"
              />
            </View>
            <Text
              style={[styles.quickLabel, { color: accents.emerald.valueColor }]}
              numberOfLines={1}
            >
              {t("quickSafetyJump")}
            </Text>
          </Pressable>
        </View>

        {/* Cross-Module Search */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t("searchTrainingPlaceholder")}
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {search ? (
            <Pressable onPress={() => setSearch("")}>
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
          ) : null}
        </View>

        {/* Module Cards List */}
        {loading ? (
          <AppCard>
            <ActivityIndicator
              color={colors.primary}
              style={{ marginVertical: 20 }}
            />
          </AppCard>
        ) : filteredModules.length === 0 ? (
          <AppCard>
            <Text
              style={{
                color: colors.textMuted,
                textAlign: "center",
                paddingVertical: 16,
              }}
            >
              {t("noTrainingMatches")}
            </Text>
          </AppCard>
        ) : (
          filteredModules.map((mod) => {
            const palette = accents[mod.accent] ?? accents.blue;
            const isDone = completedIds.includes(mod.moduleId);
            const badgeText = getLocalizedText(mod.badgeLabel, language);

            return (
              <Pressable
                key={mod.moduleId}
                onPress={() =>
                  router.push(`/knowledge/${mod.moduleId}` as never)
                }
                style={({ pressed }) => ({ opacity: pressed ? 0.85 : 1 })}
              >
                <AppCard
                  style={{
                    padding: 14,
                    marginBottom: 10,
                    borderLeftWidth: 4,
                    borderLeftColor: palette.iconBg,
                  }}
                >
                  <View style={styles.modRow}>
                    <View
                      style={[
                        styles.modIconBox,
                        { backgroundColor: palette.badgeBg },
                      ]}
                    >
                      <Ionicons
                        name={mod.icon as keyof typeof Ionicons.glyphMap}
                        size={22}
                        color={palette.iconBg}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={styles.badgeLine}>
                        <Text
                          style={[
                            styles.modBadge,
                            {
                              backgroundColor: palette.badgeBg,
                              color: palette.badgeText,
                            },
                          ]}
                        >
                          {badgeText || `Module ${mod.order}`}
                        </Text>
                        {mod.isCustom ? (
                          <StatusPill label="Custom" tone="neutral" />
                        ) : mod.isEditedOverride ? (
                          <StatusPill label="Updated" tone="warning" />
                        ) : null}
                        {isDone ? (
                          <StatusPill
                            label={t("moduleCompletedBadge")}
                            tone="success"
                          />
                        ) : null}
                      </View>

                      <Text style={[styles.modTitle, { color: colors.text }]}>
                        {getLocalizedText(mod.title, language)}
                      </Text>
                      <Text
                        style={[styles.modSub, { color: colors.textMuted }]}
                        numberOfLines={2}
                      >
                        {getLocalizedText(mod.subtitle, language)}
                      </Text>

                      <View style={styles.metaFooter}>
                        <Text
                          style={{
                            color: palette.badgeText,
                            fontSize: 11.5,
                            fontWeight: "700",
                          }}
                        >
                          {mod.sections.length} {t("sectionsCountLabel")}
                        </Text>
                        <Ionicons
                          name="chevron-forward"
                          size={16}
                          color={colors.textMuted}
                        />
                      </View>
                    </View>
                  </View>
                </AppCard>
              </Pressable>
            );
          })
        )}

        {/* Bottom Calculator Launcher Card */}
        <Pressable
          onPress={() => router.push("/knowledge/calculator" as never)}
          style={({ pressed }) => ({
            opacity: pressed ? 0.85 : 1,
            marginTop: 6,
          })}
        >
          <AppCard
            style={{
              backgroundColor: accents.blue.cardBg,
              borderColor: accents.blue.border,
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
            }}
          >
            <IconCircle icon="calculator-outline" variant="solid" size={44} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.modTitle, { color: colors.text }]}>
                {t("calcTitle")}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                {t("calcSubtitle")}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={colors.primary} />
          </AppCard>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 42 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  backBtn: { padding: 6 },
  title: { fontSize: 20, fontWeight: "800" },
  addTopicBtn: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
  },
  addTopicText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  modeBar: {
    flexDirection: "row",
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 6,
    marginBottom: 12,
  },
  modePill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  modeText: { fontSize: 13, fontWeight: "800" },
  langRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  progressCard: { paddingVertical: 14, marginBottom: 12 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  keyLabel: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  progressCount: { fontSize: 19, fontWeight: "800", marginTop: 2 },
  progressTrack: {
    height: 8,
    borderRadius: 6,
    overflow: "hidden",
    marginTop: 10,
  },
  progressFill: { height: "100%", borderRadius: 6 },
  quickRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  quickPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  quickIconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  quickLabel: { flex: 1, fontSize: 12.5, fontWeight: "800" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 14 },
  modRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  modIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  badgeLine: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    marginBottom: 5,
  },
  modBadge: {
    fontSize: 11,
    fontWeight: "800",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: "hidden",
  },
  modTitle: { fontSize: 15, fontWeight: "800", lineHeight: 20 },
  modSub: { fontSize: 12.5, marginTop: 3, lineHeight: 18 },
  metaFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
});
