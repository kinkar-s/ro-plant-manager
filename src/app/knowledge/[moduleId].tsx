import {
    AppButton,
    AppCard,
    AppScreen,
    HeroBanner,
    SelectChip,
} from "@/components/ui/BaseUI";
import { LANGUAGES } from "@/constants/i18n";
import { LcmSimulatorWidget } from "@/components/knowledge/LcmSimulatorWidget";
import { RoFlowDiagram } from "@/components/knowledge/RoFlowDiagram";
import { getCardAccents } from "@/constants/theme";
import { getLocalizedText } from "@/constants/trainingGuideData";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { getOrganizationSettings } from "@/services/orgSettingsService";
import {
    buildModuleSpeechText,
    exportBlankLogsheetPdf,
    getCompletedTrainingModuleIds,
    getMergedTrainingModules,
    toggleTrainingModuleCompletion,
} from "@/services/trainingService";
import { TrainingContentBlock, TrainingModule } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import {
    Redirect,
    router,
    useFocusEffect,
    useLocalSearchParams,
} from "expo-router";
import * as Speech from "expo-speech";
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

const SPEECH_LANG_MAP = {
  en: "en-IN",
  hi: "hi-IN",
  gu: "gu-IN",
} as const;

export default function TrainingModuleDetailScreen() {
  const { moduleId } = useLocalSearchParams<{ moduleId: string }>();
  const { session, isOnline } = useAuth();
  const { colors, isDark } = useAppTheme();
  const { language, setLanguage, t } = useI18n();

  const isAdmin = session?.role === "admin";
  const accents = getCardAccents(isDark);

  const [loading, setLoading] = useState(true);
  const [moduleData, setModuleData] = useState<TrainingModule | null>(null);
  const [nextModule, setNextModule] = useState<TrainingModule | null>(null);
  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [togglingDone, setTogglingDone] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [printingSheet, setPrintingSheet] = useState<string | null>(null);

  const loadModule = useCallback(async () => {
    if (!moduleId || !session) return;
    setLoading(true);
    try {
      const [allMods, doneIds] = await Promise.all([
        getMergedTrainingModules(isOnline),
        getCompletedTrainingModuleIds(session.userId, isOnline),
      ]);
      const idx = allMods.findIndex((m) => m.moduleId === moduleId);
      setModuleData(idx >= 0 ? allMods[idx] : null);
      setNextModule(
        idx >= 0 && idx + 1 < allMods.length ? allMods[idx + 1] : null,
      );
      setCompletedIds(doneIds);
    } catch {
      showNotice(t("trainingHubTitle"), t("errNetworkLogin"), "error");
    } finally {
      setLoading(false);
    }
  }, [moduleId, session, isOnline, t]);

  useFocusEffect(
    useCallback(() => {
      void loadModule();
      return () => {
        void Speech.stop();
        setSpeaking(false);
      };
    }, [loadModule]),
  );

  // Stop audio cleanly if user switches language mid-playback
  useEffect(() => {
    if (speaking) {
      void Speech.stop();
      setSpeaking(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  if (!session) return <Redirect href="/login" />;

  const isCompleted = Boolean(
    moduleData && completedIds.includes(moduleData.moduleId),
  );

  const handleBack = () => {
    void Speech.stop();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/knowledge" as never);
  };

  const handleToggleSpeech = () => {
    if (!moduleData) return;
    if (speaking) {
      void Speech.stop();
      setSpeaking(false);
      return;
    }

    const speechText = buildModuleSpeechText(moduleData, language);
    setSpeaking(true);
    Speech.speak(speechText, {
      language: SPEECH_LANG_MAP[language],
      rate: 0.94,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const handleToggleCompleted = async () => {
    if (!moduleData || !session) return;
    setTogglingDone(true);
    try {
      const next = await toggleTrainingModuleCompletion(
        session.userId,
        moduleData.moduleId,
        completedIds,
        isOnline,
      );
      setCompletedIds(next);
    } finally {
      setTogglingDone(false);
    }
  };

  const handlePrintLogsheet = async (
    sheetKind: "daily_shift" | "cip_record",
  ) => {
    setPrintingSheet(sheetKind);
    try {
      const org = await getOrganizationSettings();
      await exportBlankLogsheetPdf(sheetKind, org);
      showNotice(t("trainingHubTitle"), t("pdfExportedMsg"), "success");
    } catch {
      showNotice(t("trainingHubTitle"), t("errExportFailed"), "error");
    } finally {
      setPrintingSheet(null);
    }
  };

  const renderBlock = (block: TrainingContentBlock) => {
    if (block.type === "text") {
      return (
        <View key={block.id} style={styles.blockWrap}>
          {block.heading ? (
            <Text style={[styles.blockHeading, { color: colors.primary }]}>
              {getLocalizedText(block.heading, language)}
            </Text>
          ) : null}
          <Text style={[styles.bodyText, { color: colors.text }]}>
            {getLocalizedText(block.body, language)}
          </Text>
        </View>
      );
    }

    if (block.type === "bullets") {
      return (
        <View key={block.id} style={styles.blockWrap}>
          {block.heading ? (
            <Text style={[styles.blockHeading, { color: colors.primary }]}>
              {getLocalizedText(block.heading, language)}
            </Text>
          ) : null}
          {block.items.map((item, idx) => (
            <View key={`${block.id}_b_${idx}`} style={styles.bulletRow}>
              <View
                style={[styles.bulletDot, { backgroundColor: colors.primary }]}
              />
              <Text style={[styles.bodyText, { color: colors.text, flex: 1 }]}>
                {getLocalizedText(item, language)}
              </Text>
            </View>
          ))}
        </View>
      );
    }

    if (block.type === "steps") {
      return (
        <View key={block.id} style={styles.blockWrap}>
          {block.heading ? (
            <Text style={[styles.blockHeading, { color: colors.primary }]}>
              {getLocalizedText(block.heading, language)}
            </Text>
          ) : null}
          {block.steps.map((step, idx) => (
            <View
              key={`${block.id}_s_${idx}`}
              style={[
                styles.stepBox,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[styles.stepNum, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.stepNumText}>{idx + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.stepTitle, { color: colors.text }]}>
                  {getLocalizedText(step.title, language)}
                </Text>
                <Text style={[styles.stepDetail, { color: colors.textMuted }]}>
                  {getLocalizedText(step.detail, language)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      );
    }

    if (block.type === "kv") {
      return (
        <View key={block.id} style={styles.blockWrap}>
          {block.heading ? (
            <Text style={[styles.blockHeading, { color: colors.primary }]}>
              {getLocalizedText(block.heading, language)}
            </Text>
          ) : null}
          {block.rows.map((row, idx) => {
            const hlColor =
              row.highlight === "danger"
                ? accents.rose.iconBg
                : row.highlight === "warning"
                  ? accents.amber.iconBg
                  : row.highlight === "success"
                    ? accents.emerald.iconBg
                    : row.highlight === "primary"
                      ? colors.primary
                      : colors.border;

            return (
              <View
                key={`${block.id}_kv_${idx}`}
                style={[
                  styles.kvCard,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    borderLeftColor: hlColor,
                    borderLeftWidth:
                      row.highlight && row.highlight !== "normal" ? 4 : 1,
                  },
                ]}
              >
                <Text style={[styles.kvKeyText, { color: colors.textMuted }]}>
                  {getLocalizedText(row.key, language)}
                </Text>
                <Text style={[styles.kvValText, { color: colors.text }]}>
                  {getLocalizedText(row.value, language)}
                </Text>
              </View>
            );
          })}
        </View>
      );
    }

    if (block.type === "callout") {
      const palette =
        block.tone === "danger"
          ? accents.rose
          : block.tone === "warning"
            ? accents.amber
            : block.tone === "success"
              ? accents.emerald
              : accents.blue;
      const iconName: keyof typeof Ionicons.glyphMap =
        block.tone === "danger"
          ? "alert-circle"
          : block.tone === "warning"
            ? "warning"
            : block.tone === "success"
              ? "checkmark-circle"
              : "information-circle";

      return (
        <View
          key={block.id}
          style={[
            styles.calloutBox,
            {
              backgroundColor: palette.cardBg,
              borderColor: palette.iconBg,
            },
          ]}
        >
          <View style={styles.calloutHead}>
            <Ionicons name={iconName} size={18} color={palette.iconBg} />
            <Text
              style={[
                styles.calloutTitle,
                { color: palette.valueColor, flex: 1 },
              ]}
            >
              {getLocalizedText(block.title, language)}
            </Text>
          </View>
          <Text style={[styles.calloutBody, { color: colors.text }]}>
            {getLocalizedText(block.body, language)}
          </Text>
        </View>
      );
    }

    // Printable Module 10 Blank Logsheet Card
    return (
      <View
        key={block.id}
        style={[
          styles.logsheetBox,
          {
            backgroundColor: accents.indigo.cardBg,
            borderColor: accents.indigo.border,
          },
        ]}
      >
        <View style={styles.calloutHead}>
          <Ionicons
            name="document-text-outline"
            size={20}
            color={accents.indigo.iconBg}
          />
          <Text
            style={[
              styles.calloutTitle,
              { color: accents.indigo.valueColor, flex: 1 },
            ]}
          >
            {getLocalizedText(block.title, language)}
          </Text>
        </View>
        <Text
          style={[
            styles.calloutBody,
            { color: colors.textMuted, marginBottom: 12 },
          ]}
        >
          {getLocalizedText(block.description, language)}
        </Text>
        <AppButton
          label={
            block.sheetKind === "daily_shift"
              ? t("printShiftLogsheetBtn")
              : t("printCipLogsheetBtn")
          }
          loading={printingSheet === block.sheetKind}
          onPress={() => void handlePrintLogsheet(block.sheetKind)}
        />
      </View>
    );
  };

  return (
    <AppScreen>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {moduleData
            ? getLocalizedText(moduleData.badgeLabel, language) ||
              `Module ${moduleData.order}`
            : t("trainingHubTitle")}
        </Text>
        {isAdmin && moduleData ? (
          <Pressable
            onPress={() => {
              void Speech.stop();
              router.push({
                pathname: "/knowledge/editor",
                params: { moduleId: moduleData.moduleId },
              } as never);
            }}
            style={styles.backBtn}
          >
            <Ionicons name="create-outline" size={22} color={colors.primary} />
          </Pressable>
        ) : null}
      </View>

      {/* Inline Language Switcher */}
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

      {loading ? (
        <AppCard>
          <ActivityIndicator
            color={colors.primary}
            style={{ marginVertical: 20 }}
          />
        </AppCard>
      ) : !moduleData ? (
        <AppCard>
          <Text style={{ color: colors.textMuted }}>
            {t("noTrainingMatches")}
          </Text>
        </AppCard>
      ) : (
        <>
          <HeroBanner
            eyebrow={(
              getLocalizedText(moduleData.badgeLabel, language) ||
              `MODULE ${moduleData.order}`
            ).toUpperCase()}
            title={getLocalizedText(moduleData.title, language)}
            subtitle={getLocalizedText(moduleData.subtitle, language)}
          />

          {/* Audio Read-Aloud & Quick Complete Bar */}
          <View style={styles.actionRow}>
            <Pressable
              onPress={handleToggleSpeech}
              style={[
                styles.toolBtn,
                {
                  backgroundColor: speaking
                    ? colors.dangerSoft
                    : colors.primarySoft,
                  borderColor: speaking ? colors.danger : colors.primary,
                },
              ]}
            >
              <Ionicons
                name={speaking ? "stop-circle-outline" : "volume-high-outline"}
                size={18}
                color={speaking ? colors.danger : colors.primary}
              />
              <Text
                style={{
                  color: speaking ? colors.danger : colors.primary,
                  fontSize: 13,
                  fontWeight: "800",
                }}
              >
                {speaking ? t("stopListeningBtn") : t("listenGuideBtn")}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => void handleToggleCompleted()}
              disabled={togglingDone}
              style={[
                styles.toolBtn,
                {
                  backgroundColor: isCompleted
                    ? colors.successSoft
                    : colors.surface,
                  borderColor: isCompleted ? colors.success : colors.border,
                },
              ]}
            >
              <Ionicons
                name={
                  isCompleted ? "checkmark-circle" : "checkmark-circle-outline"
                }
                size={18}
                color={isCompleted ? colors.success : colors.textMuted}
              />
              <Text
                style={{
                  color: isCompleted ? colors.success : colors.text,
                  fontSize: 12.5,
                  fontWeight: "800",
                }}
                numberOfLines={1}
              >
                {isCompleted
                  ? t("moduleCompletedBadge")
                  : t("markModuleComplete")}
              </Text>
            </Pressable>
          </View>

          {moduleData.moduleId === "mod_1" ? <RoFlowDiagram /> : null}
          {moduleData.moduleId === "mod_3" ? <LcmSimulatorWidget /> : null}

          {/* Sections & Structured Blocks */}
          {moduleData.sections.map((section) => (
            <AppCard key={section.sectionId} style={styles.sectionCard}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {getLocalizedText(section.title, language)}
              </Text>
              {section.blocks.map(renderBlock)}
            </AppCard>
          ))}

          {/* Bottom Completion & Next Module Card */}
          <AppCard>
            <AppButton
              label={
                isCompleted
                  ? t("markModuleIncomplete")
                  : t("markModuleComplete")
              }
              variant={isCompleted ? "outline" : "primary"}
              loading={togglingDone}
              onPress={() => void handleToggleCompleted()}
            />

            {nextModule ? (
              <Pressable
                onPress={() => {
                  void Speech.stop();
                  router.replace(`/knowledge/${nextModule.moduleId}` as never);
                }}
                style={[styles.nextRow, { borderTopColor: colors.divider }]}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      color: colors.textMuted,
                      fontSize: 11,
                      fontWeight: "700",
                      textTransform: "uppercase",
                    }}
                  >
                    {getLocalizedText(nextModule.badgeLabel, language)}
                  </Text>
                  <Text
                    style={{
                      color: colors.primary,
                      fontSize: 14,
                      fontWeight: "800",
                      marginTop: 2,
                    }}
                    numberOfLines={1}
                  >
                    {getLocalizedText(nextModule.title, language)}
                  </Text>
                </View>
                <Ionicons
                  name="arrow-forward"
                  size={20}
                  color={colors.primary}
                />
              </Pressable>
            ) : null}
          </AppCard>
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  backBtn: { padding: 6 },
  title: { flex: 1, fontSize: 20, fontWeight: "800" },
  langRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 14,
  },
  toolBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 10,
  },
  sectionCard: { padding: 15, marginBottom: 12 },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: "800",
    marginBottom: 12,
    lineHeight: 22,
  },
  blockWrap: { marginBottom: 12 },
  blockHeading: {
    fontSize: 13,
    fontWeight: "800",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  bodyText: { fontSize: 14, lineHeight: 21 },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    marginBottom: 7,
  },
  bulletDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginTop: 7,
  },
  stepBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    padding: 11,
    marginBottom: 8,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  stepNumText: { color: "#FFFFFF", fontSize: 12, fontWeight: "800" },
  stepTitle: { fontSize: 13.5, fontWeight: "800", lineHeight: 19 },
  stepDetail: { fontSize: 13, lineHeight: 19, marginTop: 3 },
  kvCard: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  kvKeyText: {
    fontSize: 11.5,
    fontWeight: "800",
    textTransform: "uppercase",
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  kvValText: {
    fontSize: 13.5,
    fontWeight: "600",
    lineHeight: 20,
  },
  calloutBox: {
    borderWidth: 1.5,
    borderRadius: 14,
    padding: 13,
    marginBottom: 10,
  },
  calloutHead: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
  },
  calloutTitle: { fontSize: 13.5, fontWeight: "800" },
  calloutBody: { fontSize: 13.5, lineHeight: 20, fontWeight: "500" },
  logsheetBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
  },
  nextRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderTopWidth: 1,
    marginTop: 14,
    paddingTop: 12,
  },
});
