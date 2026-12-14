import {
    AppButton,
    AppCard,
    AppInput,
    IconCircle,
    KeyValueRow,
    SelectChip,
    StatusPill,
} from "@/components/ui/BaseUI";
import { AmpereZoneBar } from "@/components/knowledge/AmpereZoneBar";
import { LANGUAGES } from "@/constants/i18n";
import {
    AUTO_MPV_BRANDS,
    DEFAULT_LCM_CALCULATOR_CONFIG,
    DEFAULT_LCM_CALCULATOR_INPUT,
    HPP_HP_OPTIONS,
    RWP_HP_OPTIONS,
} from "@/constants/lcmCalculatorConfig";
import { getCardAccents } from "@/constants/theme";
import { getLocalizedText } from "@/constants/trainingGuideData";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    fetchAndCacheWorkerAssets,
    getAllPlants,
    getCachedWorkerAssets,
} from "@/services/assetService";
import {
    auditExistingPanelSettings,
    calculateLcmSettings,
    getLcmCalculatorConfig,
    savePlantLcmProfile,
    shareLcmTargetSheetPdf,
    shareLcmTargetWhatsApp,
} from "@/services/lcmCalculatorService";
import {
    DEFAULT_ORG_SETTINGS,
    getOrganizationSettings,
} from "@/services/orgSettingsService";
import {
    AmpAccuracyTier,
    LcmAuditInput,
    LcmCalculatorConfig,
    LcmCalculatorInput,
    MotorPhase,
    MotorPreset,
    OrganizationSettings,
    PanelModelType,
    Plant,
} from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { triggerErrorHaptic } from "@/utils/haptics";
import { parseOptionalNumber } from "@/utils/roCalculations";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useFocusEffect } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function LcmCalculatorScreen() {
  const { session, isOnline } = useAuth();
  const { colors, isDark } = useAppTheme();
  const { language, setLanguage, t } = useI18n();

  const isAdmin = session?.role === "admin";
  const accents = getCardAccents(isDark);

  const [loading, setLoading] = useState(true);
  const [config, setConfig] = useState<LcmCalculatorConfig>(
    DEFAULT_LCM_CALCULATOR_CONFIG,
  );
  const [org, setOrg] = useState<OrganizationSettings>(DEFAULT_ORG_SETTINGS);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [selectedPlantId, setSelectedPlantId] = useState("");

  // Main Calculator Inputs
  const [input, setInput] = useState<LcmCalculatorInput>(
    DEFAULT_LCM_CALCULATOR_INPUT,
  );
  const [rwpFlaText, setRwpFlaText] = useState(
    String(DEFAULT_LCM_CALCULATOR_INPUT.rwp.nameplateFla ?? ""),
  );
  const [rwpLiveText, setRwpLiveText] = useState("");
  const [hppFlaText, setHppFlaText] = useState(
    String(DEFAULT_LCM_CALCULATOR_INPUT.hpp.nameplateFla ?? ""),
  );
  const [hppLiveText, setHppLiveText] = useState("");

  // Built-in Panel Audit Mode (Red-Flag Checker)
  const [auditOpen, setAuditOpen] = useState(false);
  const [auditRwpHigh, setAuditRwpHigh] = useState("");
  const [auditRwpDry, setAuditRwpDry] = useState("");
  const [auditHppHigh, setAuditHppHigh] = useState("");
  const [auditHppDry, setAuditHppDry] = useState("");
  const [auditLowVolt, setAuditLowVolt] = useState("");
  const [auditHighVolt, setAuditHighVolt] = useState("");
  const [auditRwpStopLp, setAuditRwpStopLp] = useState("");
  const [auditSppWorking, setAuditSppWorking] = useState<boolean | null>(null);
  const [auditHpDryRunOn, setAuditHpDryRunOn] = useState<boolean | null>(null);
  const [auditVoltTripOn, setAuditVoltTripOn] = useState<boolean | null>(null);
  const [auditLpsOn, setAuditLpsOn] = useState<boolean | null>(null);
  const [auditHpsOn, setAuditHpsOn] = useState<boolean | null>(null);

  const [savingProfile, setSavingProfile] = useState(false);
  const [busyExport, setBusyExport] = useState<"pdf" | "wa" | null>(null);

  const loadInitial = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    try {
      const [calcCfg, orgSettings] = await Promise.all([
        getLcmCalculatorConfig(),
        getOrganizationSettings(),
      ]);
      setConfig(calcCfg);
      setOrg(orgSettings);

      if (session.role === "admin") {
        const list = await getAllPlants();
        setPlants(
          list.filter(
            (p) => p.status !== "inactive" && p.plantType !== "Domestic RO",
          ),
        );
      } else if (session.role === "worker") {
        const cached = isOnline
          ? await fetchAndCacheWorkerAssets(session.userId)
          : await getCachedWorkerAssets();
        setPlants(
          (cached?.plants ?? []).filter((p) => p.plantType !== "Domestic RO"),
        );
      }
    } catch {
      // Fall back to default calculator config cleanly offline
    } finally {
      setLoading(false);
    }
  }, [session, isOnline]);

  useFocusEffect(
    useCallback(() => {
      void loadInitial();
    }, [loadInitial]),
  );

  const effectiveInput: LcmCalculatorInput = useMemo(
    () => ({
      ...input,
      rwp: {
        ...input.rwp,
        nameplateFla: parseOptionalNumber(rwpFlaText),
        actualRunningAmp: parseOptionalNumber(rwpLiveText),
      },
      hpp: {
        ...input.hpp,
        nameplateFla: parseOptionalNumber(hppFlaText),
        actualRunningAmp: parseOptionalNumber(hppLiveText),
      },
    }),
    [input, rwpFlaText, rwpLiveText, hppFlaText, hppLiveText],
  );

  const result = useMemo(
    () => calculateLcmSettings(effectiveInput, config),
    [effectiveInput, config],
  );

  const auditInput: LcmAuditInput = useMemo(
    () => ({
      rwpHighAmp: parseOptionalNumber(auditRwpHigh),
      rwpDryRunAmp: parseOptionalNumber(auditRwpDry),
      hppHighAmp: parseOptionalNumber(auditHppHigh),
      hppDryRunAmp: parseOptionalNumber(auditHppDry),
      lowVoltage: parseOptionalNumber(auditLowVolt),
      highVoltage: parseOptionalNumber(auditHighVolt),
      rwpStopAfterLpSec: parseOptionalNumber(auditRwpStopLp),
      sppWorking: auditSppWorking,
      hpDryRunOn: auditHpDryRunOn,
      voltageTripOn: auditVoltTripOn,
      lpsOn: auditLpsOn,
      hpsOn: auditHpsOn,
    }),
    [
      auditRwpHigh,
      auditRwpDry,
      auditHppHigh,
      auditHppDry,
      auditLowVolt,
      auditHighVolt,
      auditRwpStopLp,
      auditSppWorking,
      auditHpDryRunOn,
      auditVoltTripOn,
      auditLpsOn,
      auditHpsOn,
    ],
  );

  const hasAuditValues = useMemo(
    () => Object.values(auditInput).some((v) => v !== null && v !== undefined),
    [auditInput],
  );

  const auditFindings = useMemo(
    () =>
      hasAuditValues
        ? auditExistingPanelSettings(effectiveInput, result, auditInput)
        : [],
    [hasAuditValues, effectiveInput, result, auditInput],
  );

  const prevDangerCountRef = useRef(0);

  useEffect(() => {
    const dangerCount = auditFindings.filter(
      (finding) => finding.severity === "danger",
    ).length;
    if (dangerCount > prevDangerCountRef.current) {
      triggerErrorHaptic();
    }
    prevDangerCountRef.current = dangerCount;
  }, [auditFindings]);

  const rwpPresets = useMemo(
    () =>
      config.motorPresets.filter((p) => p.role === "rwp" || p.role === "both"),
    [config.motorPresets],
  );

  const hppPresets = useMemo(
    () =>
      config.motorPresets.filter((p) => p.role === "hpp" || p.role === "both"),
    [config.motorPresets],
  );

  const selectedPlant = useMemo(
    () => plants.find((p) => p.plantId === selectedPlantId) ?? null,
    [plants, selectedPlantId],
  );

  if (!session) return <Redirect href="/login" />;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/knowledge" as never);
  };

  const applyPanelModel = (model: PanelModelType) => {
    const rwpPhase: MotorPhase = model === "3:3" ? "3-phase" : "1-phase";
    const hppPhase: MotorPhase = model === "1:1" ? "1-phase" : "3-phase";
    setInput((prev) => ({
      ...prev,
      panelModel: model,
      rwp: { ...prev.rwp, phase: rwpPhase },
      hpp: { ...prev.hpp, phase: hppPhase },
    }));
  };

  const applyMotorPreset = (target: "rwp" | "hpp", preset: MotorPreset) => {
    setInput((prev) => ({
      ...prev,
      [target]: {
        ...prev[target],
        hp: preset.hp,
        phase: preset.phase,
        nameplateFla: preset.nameplateFla,
        presetName: preset.name,
      },
    }));
    if (target === "rwp") {
      setRwpFlaText(String(preset.nameplateFla));
      setRwpLiveText("");
    } else {
      setHppFlaText(String(preset.nameplateFla));
      setHppLiveText("");
    }
  };

  const handleSelectPlant = (plant: Plant | null) => {
    if (!plant) {
      setSelectedPlantId("");
      return;
    }
    setSelectedPlantId(plant.plantId);
    if (plant.lcmPanelProfile) {
      const p = plant.lcmPanelProfile;
      setInput(p);
      setRwpFlaText(p.rwp.nameplateFla ? String(p.rwp.nameplateFla) : "");
      setRwpLiveText(
        p.rwp.actualRunningAmp ? String(p.rwp.actualRunningAmp) : "",
      );
      setHppFlaText(p.hpp.nameplateFla ? String(p.hpp.nameplateFla) : "");
      setHppLiveText(
        p.hpp.actualRunningAmp ? String(p.hpp.actualRunningAmp) : "",
      );
    }
  };

  const handleSaveToPlant = async () => {
    if (!selectedPlant || !session) return;
    setSavingProfile(true);
    try {
      await savePlantLcmProfile(
        selectedPlant.plantId,
        selectedPlant.plantName,
        effectiveInput,
        session,
      );
      setPlants((prev) =>
        prev.map((p) =>
          p.plantId === selectedPlant.plantId
            ? { ...p, lcmPanelProfile: effectiveInput }
            : p,
        ),
      );
      showNotice(
        selectedPlant.plantName,
        t("profileSavedToPlantMsg"),
        "success",
      );
    } catch {
      showNotice(t("calcTitle"), t("errNetworkLogin"), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const siteTitle = selectedPlant
    ? `${selectedPlant.plantName} (${selectedPlant.plantCode})`
    : `Custom ${input.panelModel} RO Plant`;

  const handleSharePdf = async () => {
    setBusyExport("pdf");
    try {
      await shareLcmTargetSheetPdf(
        result,
        effectiveInput,
        org,
        siteTitle,
        language,
      );
      showNotice(t("shareTargetPdfBtn"), t("pdfExportedMsg"), "success");
    } catch {
      showNotice(t("shareTargetPdfBtn"), t("errExportFailed"), "error");
    } finally {
      setBusyExport(null);
    }
  };

  const handleShareWhatsApp = async () => {
    setBusyExport("wa");
    try {
      const mode = await shareLcmTargetWhatsApp(
        result,
        effectiveInput,
        org,
        siteTitle,
      );
      if (mode === "copied") {
        showNotice(t("shareTargetWaBtn"), t("whatsappCopiedMsg"), "success");
      }
    } catch {
      showNotice(t("shareTargetWaBtn"), t("errExportFailed"), "error");
    } finally {
      setBusyExport(null);
    }
  };

  const accuracyMeta = (tier: AmpAccuracyTier) => {
    if (tier === "live") {
      return { label: t("accuracyLiveBadge"), tone: "success" as const };
    }
    if (tier === "fla") {
      return { label: t("accuracyFlaBadge"), tone: "warning" as const };
    }
    return { label: t("accuracyHpBadge"), tone: "neutral" as const };
  };

  const rwpAcc = accuracyMeta(result.summary.rwpTier);
  const hppAcc = accuracyMeta(result.summary.hppTier);

  const toggleTriState = (
    current: boolean | null,
    target: boolean,
    setter: (v: boolean | null) => void,
  ) => {
    setter(current === target ? null : target);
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
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("calcTitle")}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {t("calcSubtitle")}
            </Text>
          </View>
          {isAdmin ? (
            <IconCircle
              icon="options-outline"
              variant="soft"
              size={42}
              onPress={() =>
                router.push("/knowledge/calculator-config" as never)
              }
            />
          ) : null}
        </View>

        {/* 2-Part Top Switcher: Training Guide | LCM Calculator */}
        <View
          style={[
            styles.modeBar,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Pressable
            onPress={() => router.replace("/knowledge" as never)}
            style={styles.modePill}
          >
            <Ionicons name="book-outline" size={16} color={colors.primary} />
            <Text style={[styles.modeText, { color: colors.text }]}>
              {t("tabTrainingGuide")}
            </Text>
          </Pressable>

          <View style={[styles.modePill, { backgroundColor: colors.primary }]}>
            <Ionicons name="calculator-outline" size={16} color="#FFFFFF" />
            <Text style={[styles.modeText, { color: "#FFFFFF" }]}>
              {t("tabLcmCalculator")}
            </Text>
          </View>
        </View>

        {/* Inline Language Switcher */}
        <View style={styles.chipsRow}>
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
        ) : (
          <>
            {/* Load Plant Profile (Optional) */}
            {plants.length > 0 ? (
              <AppCard>
                <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                  {t("loadPlantProfileLabel")}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.hScrollRow}
                >
                  <SelectChip
                    label={t("customCalculation")}
                    selected={selectedPlantId === ""}
                    onPress={() => handleSelectPlant(null)}
                  />
                  {plants.map((p) => (
                    <SelectChip
                      key={p.plantId}
                      label={
                        p.lcmPanelProfile ? `${p.plantName} ★` : p.plantName
                      }
                      selected={selectedPlantId === p.plantId}
                      onPress={() => handleSelectPlant(p)}
                    />
                  ))}
                </ScrollView>

                {isAdmin && selectedPlant ? (
                  <View style={{ marginTop: 12 }}>
                    <AppButton
                      label={`${t("saveToPlantBtn")} (${selectedPlant.plantName})`}
                      variant="outline"
                      loading={savingProfile}
                      onPress={() => void handleSaveToPlant()}
                    />
                  </View>
                ) : null}
              </AppCard>
            ) : null}

            {/* 1. Panel & Electricity Supply */}
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("panelPowerSection")}
              </Text>

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("panelModelLabel")}
              </Text>
              <View style={styles.chipsRow}>
                {(["1:3", "1:1", "3:3"] as PanelModelType[]).map((m) => (
                  <SelectChip
                    key={m}
                    label={
                      m === "1:3"
                        ? "1:3 (1-Ph RWP + 3-Ph HPP)"
                        : m === "1:1"
                          ? "1:1 (Both 1-Ph)"
                          : "3:3 (Both 3-Ph)"
                    }
                    selected={input.panelModel === m}
                    onPress={() => applyPanelModel(m)}
                  />
                ))}
              </View>

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("voltageSenseLabel")}
              </Text>
              <View style={styles.chipsRow}>
                <SelectChip
                  label={t("volt230Pn")}
                  selected={input.voltageSenseMode === "230v_pn"}
                  onPress={() =>
                    setInput((p) => ({ ...p, voltageSenseMode: "230v_pn" }))
                  }
                />
                <SelectChip
                  label={t("volt415Ll")}
                  selected={input.voltageSenseMode === "415v_ll"}
                  onPress={() =>
                    setInput((p) => ({ ...p, voltageSenseMode: "415v_ll" }))
                  }
                />
              </View>
            </AppCard>

            {/* 2. RWP Motor Card */}
            <AppCard>
              <View style={styles.rowBetween}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: colors.text, marginBottom: 0 },
                  ]}
                >
                  {t("rwpMotorSection")}
                </Text>
                <StatusPill
                  label={`${result.summary.rwp.highAmpLimit} A / ${result.summary.rwp.dryRunAmp} A`}
                  tone="success"
                />
              </View>
              <View style={{ marginVertical: 8, alignSelf: "flex-start" }}>
                <StatusPill label={rwpAcc.label} tone={rwpAcc.tone} />
              </View>
              <AmpereZoneBar
                dryRunAmp={result.summary.rwp.dryRunAmp}
                highAmp={result.summary.rwp.highAmpLimit}
                runningAmp={result.summary.rwp.estimatedRunningAmp}
              />

              {rwpPresets.length > 0 ? (
                <>
                  <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                    {t("motorPresetLabel")}
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={[
                      styles.hScrollRow,
                      { marginBottom: 12 },
                    ]}
                  >
                    {rwpPresets.map((preset) => (
                      <SelectChip
                        key={preset.presetId}
                        label={preset.name}
                        selected={input.rwp.presetName === preset.name}
                        onPress={() => applyMotorPreset("rwp", preset)}
                      />
                    ))}
                  </ScrollView>
                </>
              ) : null}

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("motorPhaseLabel")}
              </Text>
              <View style={styles.chipsRow}>
                <SelectChip
                  label={t("phase1Label")}
                  selected={input.rwp.phase === "1-phase"}
                  onPress={() =>
                    setInput((p) => ({
                      ...p,
                      rwp: {
                        ...p.rwp,
                        phase: "1-phase",
                        presetName: undefined,
                      },
                    }))
                  }
                />
                <SelectChip
                  label={t("phase3Label")}
                  selected={input.rwp.phase === "3-phase"}
                  onPress={() =>
                    setInput((p) => ({
                      ...p,
                      rwp: {
                        ...p.rwp,
                        phase: "3-phase",
                        presetName: undefined,
                      },
                    }))
                  }
                />
              </View>

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("motorHpLabel")}
              </Text>
              <View style={styles.chipsRow}>
                {RWP_HP_OPTIONS.map((hp) => (
                  <SelectChip
                    key={`rwp_${hp}`}
                    label={`${hp} HP`}
                    selected={input.rwp.hp === hp}
                    onPress={() =>
                      setInput((p) => ({
                        ...p,
                        rwp: { ...p.rwp, hp, presetName: undefined },
                      }))
                    }
                  />
                ))}
              </View>

              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <AppInput
                    label={t("nameplateFlaLabel")}
                    value={rwpFlaText}
                    onChangeText={(v) =>
                      setRwpFlaText(v.replace(/[^0-9.]/g, ""))
                    }
                    keyboardType="decimal-pad"
                    placeholder="e.g. 2.5"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <AppInput
                    label={t("liveRunningAmpLabel")}
                    value={rwpLiveText}
                    onChangeText={(v) =>
                      setRwpLiveText(v.replace(/[^0-9.]/g, ""))
                    }
                    keyboardType="decimal-pad"
                    placeholder="e.g. 2.1"
                  />
                </View>
              </View>

              {result.summary.rwp.overNameplateWarning ? (
                <View
                  style={[
                    styles.warnBox,
                    {
                      backgroundColor: accents.rose.cardBg,
                      borderColor: accents.rose.iconBg,
                    },
                  ]}
                >
                  <Ionicons
                    name="warning"
                    size={16}
                    color={accents.rose.iconBg}
                  />
                  <Text
                    style={{
                      color: accents.rose.valueColor,
                      fontSize: 12,
                      fontWeight: "700",
                      flex: 1,
                    }}
                  >
                    {getLocalizedText(
                      result.summary.rwp.overNameplateWarning,
                      language,
                    )}
                  </Text>
                </View>
              ) : null}
            </AppCard>

            {/* 3. HPP Motor Card */}
            <AppCard>
              <View style={styles.rowBetween}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: colors.text, marginBottom: 0 },
                  ]}
                >
                  {t("hppMotorSection")}
                </Text>
                <StatusPill
                  label={`${result.summary.hpp.highAmpLimit} A / ${result.summary.hpp.dryRunAmp} A`}
                  tone="success"
                />
              </View>
              <View style={{ marginVertical: 8, alignSelf: "flex-start" }}>
                <StatusPill label={hppAcc.label} tone={hppAcc.tone} />
              </View>
              <AmpereZoneBar
                dryRunAmp={result.summary.hpp.dryRunAmp}
                highAmp={result.summary.hpp.highAmpLimit}
                runningAmp={result.summary.hpp.estimatedRunningAmp}
              />

              {hppPresets.length > 0 ? (
                <>
                  <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                    {t("motorPresetLabel")}
                  </Text>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={[
                      styles.hScrollRow,
                      { marginBottom: 12 },
                    ]}
                  >
                    {hppPresets.map((preset) => (
                      <SelectChip
                        key={preset.presetId}
                        label={preset.name}
                        selected={input.hpp.presetName === preset.name}
                        onPress={() => applyMotorPreset("hpp", preset)}
                      />
                    ))}
                  </ScrollView>
                </>
              ) : null}

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("motorPhaseLabel")}
              </Text>
              <View style={styles.chipsRow}>
                <SelectChip
                  label={t("phase1Label")}
                  selected={input.hpp.phase === "1-phase"}
                  onPress={() =>
                    setInput((p) => ({
                      ...p,
                      hpp: {
                        ...p.hpp,
                        phase: "1-phase",
                        presetName: undefined,
                      },
                    }))
                  }
                />
                <SelectChip
                  label={t("phase3Label")}
                  selected={input.hpp.phase === "3-phase"}
                  onPress={() =>
                    setInput((p) => ({
                      ...p,
                      hpp: {
                        ...p.hpp,
                        phase: "3-phase",
                        presetName: undefined,
                      },
                    }))
                  }
                />
              </View>

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("motorHpLabel")}
              </Text>
              <View style={styles.chipsRow}>
                {HPP_HP_OPTIONS.map((hp) => (
                  <SelectChip
                    key={`hpp_${hp}`}
                    label={`${hp} HP`}
                    selected={input.hpp.hp === hp}
                    onPress={() =>
                      setInput((p) => ({
                        ...p,
                        hpp: { ...p.hpp, hp, presetName: undefined },
                      }))
                    }
                  />
                ))}
              </View>

              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <AppInput
                    label={t("nameplateFlaLabel")}
                    value={hppFlaText}
                    onChangeText={(v) =>
                      setHppFlaText(v.replace(/[^0-9.]/g, ""))
                    }
                    keyboardType="decimal-pad"
                    placeholder="e.g. 3.9"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <AppInput
                    label={t("liveRunningAmpLabel")}
                    value={hppLiveText}
                    onChangeText={(v) =>
                      setHppLiveText(v.replace(/[^0-9.]/g, ""))
                    }
                    keyboardType="decimal-pad"
                    placeholder="e.g. 3.5"
                  />
                </View>
              </View>

              {result.summary.hpp.overNameplateWarning ? (
                <View
                  style={[
                    styles.warnBox,
                    {
                      backgroundColor: accents.rose.cardBg,
                      borderColor: accents.rose.iconBg,
                    },
                  ]}
                >
                  <Ionicons
                    name="warning"
                    size={16}
                    color={accents.rose.iconBg}
                  />
                  <Text
                    style={{
                      color: accents.rose.valueColor,
                      fontSize: 12,
                      fontWeight: "700",
                      flex: 1,
                    }}
                  >
                    {getLocalizedText(
                      result.summary.hpp.overNameplateWarning,
                      language,
                    )}
                  </Text>
                </View>
              ) : null}
            </AppCard>

            {/* 4. Site Hardware & Water Toggles */}
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("siteHardwareSection")}
              </Text>

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("hasFsvLabel")}
              </Text>
              <View style={styles.chipsRow}>
                <SelectChip
                  label={t("yesLabel")}
                  selected={input.hasFsvValve}
                  onPress={() => setInput((p) => ({ ...p, hasFsvValve: true }))}
                />
                <SelectChip
                  label={t("noLabel")}
                  selected={!input.hasFsvValve}
                  onPress={() =>
                    setInput((p) => ({ ...p, hasFsvValve: false }))
                  }
                />
              </View>

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("rawTdsLevelLabel")}
              </Text>
              <View style={styles.chipsRow}>
                <SelectChip
                  label={t("tdsNormalOption")}
                  selected={input.rawWaterTds === "normal"}
                  onPress={() =>
                    setInput((p) => ({ ...p, rawWaterTds: "normal" }))
                  }
                />
                <SelectChip
                  label={t("tdsHighOption")}
                  selected={input.rawWaterTds === "high"}
                  onPress={() =>
                    setInput((p) => ({ ...p, rawWaterTds: "high" }))
                  }
                />
              </View>

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("filterValveTypeLabel")}
              </Text>
              <View style={styles.chipsRow}>
                <SelectChip
                  label={t("valveManualOption")}
                  selected={input.mpvType === "manual"}
                  onPress={() => setInput((p) => ({ ...p, mpvType: "manual" }))}
                />
                <SelectChip
                  label={t("valveAutoOption")}
                  selected={input.mpvType === "auto"}
                  onPress={() => setInput((p) => ({ ...p, mpvType: "auto" }))}
                />
              </View>

              {input.mpvType === "auto" ? (
                <>
                  <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                    {t("autoMpvBrandLabel")}
                  </Text>
                  <View style={styles.chipsRow}>
                    {AUTO_MPV_BRANDS.map((brand) => (
                      <SelectChip
                        key={brand}
                        label={brand}
                        selected={input.autoMpvBrand === brand}
                        onPress={() =>
                          setInput((p) => ({ ...p, autoMpvBrand: brand }))
                        }
                      />
                    ))}
                  </View>

                  <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                    {t("autoMpvCountLabel")}
                  </Text>
                  <View style={styles.chipsRow}>
                    {[1, 2].map((cnt) => (
                      <SelectChip
                        key={`mpv_${cnt}`}
                        label={`${cnt} MPV`}
                        selected={input.numberOfMpv === cnt}
                        onPress={() =>
                          setInput((p) => ({ ...p, numberOfMpv: cnt }))
                        }
                      />
                    ))}
                  </View>
                </>
              ) : null}

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("onlineTdsProbeLabel")}
              </Text>
              <View style={styles.chipsRow}>
                <SelectChip
                  label={t("yesLabel")}
                  selected={input.hasOnlineTdsProbe}
                  onPress={() =>
                    setInput((p) => ({ ...p, hasOnlineTdsProbe: true }))
                  }
                />
                <SelectChip
                  label={t("noLabel")}
                  selected={!input.hasOnlineTdsProbe}
                  onPress={() =>
                    setInput((p) => ({ ...p, hasOnlineTdsProbe: false }))
                  }
                />
              </View>

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("dosingFloatLabel")}
              </Text>
              <View style={styles.chipsRow}>
                <SelectChip
                  label={t("yesLabel")}
                  selected={input.hasDosingTankFloat}
                  onPress={() =>
                    setInput((p) => ({ ...p, hasDosingTankFloat: true }))
                  }
                />
                <SelectChip
                  label={t("noLabel")}
                  selected={!input.hasDosingTankFloat}
                  onPress={() =>
                    setInput((p) => ({ ...p, hasDosingTankFloat: false }))
                  }
                />
              </View>
            </AppCard>

            {/* ============================================================== */}
            {/* CALCULATED OUTPUTS: PASSWORD 007, 123, 234 & DYNAMIC SAFETY    */}
            {/* ============================================================== */}
            <AppCard
              style={{
                borderLeftWidth: 4,
                borderLeftColor: accents.blue.iconBg,
              }}
            >
              <Text style={[styles.sectionTitle, { color: colors.primary }]}>
                {t("pwd007Title")}
              </Text>

              <Text style={[styles.subGroup, { color: colors.textMuted }]}>
                1. FLUSHING SETTINGS
              </Text>
              <KeyValueRow
                label="SLOW FLUSHING"
                value={`${result.password007.flushingSettings.slowFlushing} (${result.password007.flushingSettings.slowFlushingTime})`}
              />
              <KeyValueRow
                label="HPP ON DELAY TIME"
                value={result.password007.flushingSettings.hppOnDelayTime}
                valueColor={colors.primary}
              />
              <KeyValueRow
                label="FAST FLUSHING"
                value={`${result.password007.flushingSettings.fastFlushing} (${result.password007.flushingSettings.fastFlushingTime})`}
              />
              <KeyValueRow
                label="FLUSING INTERVAL"
                value={`${result.password007.flushingSettings.flushingIntervalOperation} (${result.password007.flushingSettings.flushingIntervalTime})`}
              />

              <Text style={[styles.subGroup, { color: colors.textMuted }]}>
                2. PUMP OVER AMPERE SETTINGS
              </Text>
              <KeyValueRow
                label="RWP HIGH AMP LIM SET"
                value={`${result.password007.pumpOverAmpereSettings.rwpHighAmpLimSet} (${result.password007.pumpOverAmpereSettings.rwpHighAmpSafeRange})`}
                valueColor={colors.primary}
              />
              <KeyValueRow
                label="HPP HIGH AMP LIM SET"
                value={`${result.password007.pumpOverAmpereSettings.hppHighAmpLimSet} (${result.password007.pumpOverAmpereSettings.hppHighAmpSafeRange})`}
                valueColor={colors.primary}
              />

              <Text style={[styles.subGroup, { color: colors.textMuted }]}>
                3. PUMP DRY RUN SETTINGS
              </Text>
              <KeyValueRow
                label="RW PUMP DRY RUN"
                value={`ON • ${result.password007.pumpDryRunSettings.rwpDryRunAmpSet} (${result.password007.pumpDryRunSettings.rwpDryRunSafeRange})`}
                valueColor={colors.success}
              />
              <KeyValueRow
                label="HP PUMP DRY RUN"
                value={`ON • ${result.password007.pumpDryRunSettings.hppDryRunAmpSet} (${result.password007.pumpDryRunSettings.hppDryRunSafeRange})`}
                valueColor={colors.success}
              />

              <Text style={[styles.subGroup, { color: colors.textMuted }]}>
                4. LOW / HI PRESSURE DELAYS
              </Text>
              <KeyValueRow
                label="AFTER LP TRIP DELAY"
                value={
                  result.password007.lowHiPressureSettings.afterLpTripDelay
                }
              />
              <KeyValueRow
                label="AFTER HP TRIP DELAY"
                value={
                  result.password007.lowHiPressureSettings.afterHpTripDelay
                }
                valueColor={colors.danger}
              />
              <KeyValueRow
                label="RWP STOP AFTR LP DELAY"
                value={
                  result.password007.lowHiPressureSettings
                    .rwpStopAfterLpTripDelay
                }
              />

              <Text style={[styles.subGroup, { color: colors.textMuted }]}>
                5. DISPLAY SETTINGS
              </Text>
              <KeyValueRow
                label="SCROLL / COND / TDS"
                value={`ON / OFF / ${result.password007.displaySettings.tdsDisplay}`}
              />
              <KeyValueRow label="TDS & COND OFFSETS" value="000" />

              <Text style={[styles.subGroup, { color: colors.textMuted }]}>
                6. INCOMING VOLTAGE & SPP
              </Text>
              <KeyValueRow
                label="VOLTAGE TRIPING OPR."
                value="ON"
                valueColor={colors.success}
              />
              <KeyValueRow
                label="LOW / HIGH VOLTAGE TRIP"
                value={`${result.password007.incomingVoltageSettings.lowVoltageTrip} / ${result.password007.incomingVoltageSettings.highVoltageTrip}`}
                valueColor={colors.primary}
              />
              <KeyValueRow
                label="SPP TRIPING"
                value={result.password007.incomingVoltageSettings.sppTripping}
                valueColor={
                  result.password007.incomingVoltageSettings.sppTripping ===
                  "WORKING"
                    ? colors.success
                    : colors.warning
                }
              />
              <KeyValueRow
                label="VOLTAGE (+/-) OFFSET"
                value="000"
                showDivider={false}
              />
            </AppCard>

            {/* Password 123 & 234 Cards */}
            <AppCard
              style={{
                borderLeftWidth: 4,
                borderLeftColor: accents.teal.iconBg,
              }}
            >
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("pwd123Title")}
              </Text>
              <KeyValueRow
                label="MPV OPERATION"
                value={result.password123.mpvOperation}
              />
              <KeyValueRow
                label="MPV TYPE"
                value={result.password123.mpvType}
              />
              <KeyValueRow
                label="NUMBER OF MPV"
                value={String(result.password123.numberOfMpv)}
                showDivider={false}
              />
            </AppCard>

            <AppCard
              style={{
                borderLeftWidth: 4,
                borderLeftColor: accents.emerald.iconBg,
              }}
            >
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("pwd234Title")}
              </Text>
              <KeyValueRow label="RAW WATER TANK SWITCH" value="ON" />
              <KeyValueRow label="TREATED WATER TANK SWITCH" value="ON" />
              <KeyValueRow
                label="DOSING CHEMICAL TANK SWITCH"
                value={result.password234.dosingChemicalTankSwitch}
              />
              <KeyValueRow
                label="LOW PRESSURE SWITCH (LPS)"
                value={result.password234.lowPressureSwitch}
                valueColor={colors.danger}
              />
              <KeyValueRow
                label="HIGH PRESSURE SWITCH (HPS)"
                value={result.password234.highPressureSwitch}
                valueColor={colors.danger}
                showDivider={false}
              />
            </AppCard>

            {/* Dynamic Site Safety Rules */}
            <AppCard
              style={{
                backgroundColor: accents.amber.cardBg,
                borderColor: accents.amber.border,
              }}
            >
              <Text
                style={[
                  styles.sectionTitle,
                  { color: accents.amber.valueColor },
                ]}
              >
                {t("dynamicSafetyTitle")}
              </Text>
              {result.dynamicSafetyNotes.map((note, idx) => (
                <View key={`note_${idx}`} style={styles.bulletRow}>
                  <View
                    style={[
                      styles.bulletDot,
                      { backgroundColor: accents.amber.iconBg },
                    ]}
                  />
                  <Text
                    style={{
                      color: colors.text,
                      fontSize: 13,
                      lineHeight: 19,
                      flex: 1,
                    }}
                  >
                    {getLocalizedText(note, language)}
                  </Text>
                </View>
              ))}
            </AppCard>

            {/* Collapsible Panel Audit Mode (Red-Flag Checker) */}
            <AppCard>
              <Pressable
                onPress={() => setAuditOpen((p) => !p)}
                style={styles.rowBetween}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.sectionTitle,
                      { color: colors.text, marginBottom: 2 },
                    ]}
                  >
                    {t("auditModeTitle")}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {t("auditModeSubtitle")}
                  </Text>
                </View>
                <Ionicons
                  name={auditOpen ? "chevron-up" : "chevron-down"}
                  size={20}
                  color={colors.primary}
                />
              </Pressable>

              {auditOpen ? (
                <View style={{ marginTop: 14 }}>
                  <View style={styles.row2}>
                    <View style={{ flex: 1 }}>
                      <AppInput
                        label="Site RWP High (A)"
                        value={auditRwpHigh}
                        onChangeText={(v) =>
                          setAuditRwpHigh(v.replace(/[^0-9.]/g, ""))
                        }
                        keyboardType="decimal-pad"
                        placeholder="e.g. 6.0"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppInput
                        label="Site RWP Dry (A)"
                        value={auditRwpDry}
                        onChangeText={(v) =>
                          setAuditRwpDry(v.replace(/[^0-9.]/g, ""))
                        }
                        keyboardType="decimal-pad"
                        placeholder="e.g. 1.0"
                      />
                    </View>
                  </View>

                  <View style={styles.row2}>
                    <View style={{ flex: 1 }}>
                      <AppInput
                        label="Site HPP High (A)"
                        value={auditHppHigh}
                        onChangeText={(v) =>
                          setAuditHppHigh(v.replace(/[^0-9.]/g, ""))
                        }
                        keyboardType="decimal-pad"
                        placeholder="e.g. 10.0"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppInput
                        label="Site HPP Dry (A)"
                        value={auditHppDry}
                        onChangeText={(v) =>
                          setAuditHppDry(v.replace(/[^0-9.]/g, ""))
                        }
                        keyboardType="decimal-pad"
                        placeholder="e.g. 2.0"
                      />
                    </View>
                  </View>

                  <View style={styles.row2}>
                    <View style={{ flex: 1 }}>
                      <AppInput
                        label="Site Low Volt (V)"
                        value={auditLowVolt}
                        onChangeText={(v) =>
                          setAuditLowVolt(v.replace(/\D/g, ""))
                        }
                        keyboardType="number-pad"
                        placeholder="185"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <AppInput
                        label="Site High Volt (V)"
                        value={auditHighVolt}
                        onChangeText={(v) =>
                          setAuditHighVolt(v.replace(/\D/g, ""))
                        }
                        keyboardType="number-pad"
                        placeholder="265"
                      />
                    </View>
                  </View>

                  <AppInput
                    label="Site RWP Stop After LP (sec)"
                    value={auditRwpStopLp}
                    onChangeText={(v) =>
                      setAuditRwpStopLp(v.replace(/\D/g, ""))
                    }
                    keyboardType="number-pad"
                    placeholder="e.g. 20 (or 130)"
                  />

                  <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                    SITE SAFETY SWITCH STATES (TAP TO CHECK)
                  </Text>
                  <View style={styles.chipsRow}>
                    <SelectChip
                      label="SPP: OFF"
                      selected={auditSppWorking === false}
                      onPress={() =>
                        toggleTriState(
                          auditSppWorking,
                          false,
                          setAuditSppWorking,
                        )
                      }
                    />
                    <SelectChip
                      label="HP Dry Run: OFF"
                      selected={auditHpDryRunOn === false}
                      onPress={() =>
                        toggleTriState(
                          auditHpDryRunOn,
                          false,
                          setAuditHpDryRunOn,
                        )
                      }
                    />
                    <SelectChip
                      label="Voltage Trip: OFF"
                      selected={auditVoltTripOn === false}
                      onPress={() =>
                        toggleTriState(
                          auditVoltTripOn,
                          false,
                          setAuditVoltTripOn,
                        )
                      }
                    />
                    <SelectChip
                      label="Pwd 234 LPS: OFF"
                      selected={auditLpsOn === false}
                      onPress={() =>
                        toggleTriState(auditLpsOn, false, setAuditLpsOn)
                      }
                    />
                    <SelectChip
                      label="Pwd 234 HPS: OFF"
                      selected={auditHpsOn === false}
                      onPress={() =>
                        toggleTriState(auditHpsOn, false, setAuditHpsOn)
                      }
                    />
                  </View>

                  {/* Live Audit Findings */}
                  {hasAuditValues ? (
                    auditFindings.length === 0 ? (
                      <View
                        style={[
                          styles.warnBox,
                          {
                            backgroundColor: accents.emerald.cardBg,
                            borderColor: accents.emerald.iconBg,
                            marginTop: 8,
                          },
                        ]}
                      >
                        <Ionicons
                          name="checkmark-circle"
                          size={18}
                          color={accents.emerald.iconBg}
                        />
                        <Text
                          style={{
                            color: accents.emerald.valueColor,
                            fontSize: 12.5,
                            fontWeight: "700",
                            flex: 1,
                          }}
                        >
                          {t("auditAllSafeMsg")}
                        </Text>
                      </View>
                    ) : (
                      <View style={{ marginTop: 8, gap: 8 }}>
                        <Text
                          style={{
                            color: colors.danger,
                            fontSize: 13,
                            fontWeight: "800",
                          }}
                        >
                          {t("auditRedFlagsFound")} ({auditFindings.length})
                        </Text>
                        {auditFindings.map((f) => {
                          const p =
                            f.severity === "danger"
                              ? accents.rose
                              : accents.amber;
                          return (
                            <View
                              key={f.code}
                              style={[
                                styles.warnBox,
                                {
                                  backgroundColor: p.cardBg,
                                  borderColor: p.iconBg,
                                },
                              ]}
                            >
                              <Ionicons
                                name="flag"
                                size={16}
                                color={p.iconBg}
                              />
                              <View style={{ flex: 1 }}>
                                <Text
                                  style={{
                                    color: p.valueColor,
                                    fontSize: 13,
                                    fontWeight: "800",
                                  }}
                                >
                                  {getLocalizedText(f.title, language)}
                                </Text>
                                <Text
                                  style={{
                                    color: colors.text,
                                    fontSize: 12,
                                    marginTop: 2,
                                    lineHeight: 17,
                                  }}
                                >
                                  {getLocalizedText(f.detail, language)}
                                </Text>
                              </View>
                            </View>
                          );
                        })}
                      </View>
                    )
                  ) : null}
                </View>
              ) : null}
            </AppCard>

            {/* Export / Share Target Card */}
            <AppCard>
              <View style={{ gap: 10 }}>
                <AppButton
                  label={t("shareTargetPdfBtn")}
                  loading={busyExport === "pdf"}
                  onPress={() => void handleSharePdf()}
                />
                <AppButton
                  label={t("shareTargetWaBtn")}
                  variant="outline"
                  loading={busyExport === "wa"}
                  onPress={() => void handleShareWhatsApp()}
                />
              </View>
            </AppCard>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 44 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  backBtn: { padding: 6 },
  title: { fontSize: 20, fontWeight: "800" },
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
  sectionTitle: { fontSize: 15.5, fontWeight: "800", marginBottom: 10 },
  subGroup: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.5,
    marginTop: 10,
    marginBottom: 2,
  },
  keyLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.55,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  hScrollRow: { gap: 8 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  row2: { flexDirection: "row", gap: 10 },
  warnBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    marginBottom: 7,
  },
  bulletDot: { width: 7, height: 7, borderRadius: 4, marginTop: 6 },
});
