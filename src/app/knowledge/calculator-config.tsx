import {
    AppButton,
    AppCard,
    AppInput,
    AppScreen,
    SelectChip,
    StatusPill,
} from "@/components/ui/BaseUI";
import { DEFAULT_LCM_CALCULATOR_CONFIG } from "@/constants/lcmCalculatorConfig";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    getLcmCalculatorConfig,
    saveLcmCalculatorConfig,
} from "@/services/lcmCalculatorService";
import { LcmCalculatorConfig, MotorPhase, MotorPreset } from "@/types/models";
import { confirmAction, showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function CalculatorConfigScreen() {
  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [lowV230, setLowV230] = useState("185");
  const [highV230, setHighV230] = useState("265");
  const [lowV415, setLowV415] = useState("350");
  const [highV415, setHighV415] = useState("460");

  const [liveHighMult, setLiveHighMult] = useState("1.25");
  const [liveDryMult, setLiveDryMult] = useState("0.52");
  const [flaHighMult, setFlaHighMult] = useState("1.22");
  const [flaDryMult, setFlaDryMult] = useState("0.48");

  const [lpDelay, setLpDelay] = useState("010–015 sec");
  const [hpDelay, setHpDelay] = useState("000–002 sec");
  const [rwpStopDelay, setRwpStopDelay] = useState("015–020 S");
  const [pressureRange, setPressureRange] = useState("8–12 kg/cm²");

  const [presets, setPresets] = useState<MotorPreset[]>([]);

  // Inline Add Preset draft
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState<MotorPreset["role"]>("hpp");
  const [newPhase, setNewPhase] = useState<MotorPhase>("3-phase");
  const [newHp, setNewHp] = useState("2.0");
  const [newFla, setNewFla] = useState("");
  const [newNotes, setNewNotes] = useState("");

  const populateState = (cfg: LcmCalculatorConfig) => {
    setLowV230(String(cfg.lowVoltageTrip230));
    setHighV230(String(cfg.highVoltageTrip230));
    setLowV415(String(cfg.lowVoltageTrip415));
    setHighV415(String(cfg.highVoltageTrip415));
    setLiveHighMult(String(cfg.highAmpMultiplierLive));
    setLiveDryMult(String(cfg.dryRunMultiplierLive));
    setFlaHighMult(String(cfg.highAmpMultiplierFla));
    setFlaDryMult(String(cfg.dryRunMultiplierFla));
    setLpDelay(cfg.afterLpTripDelay);
    setHpDelay(cfg.afterHpTripDelay);
    setRwpStopDelay(cfg.rwpStopAfterLpDelay);
    setPressureRange(cfg.operatingPressureRange);
    setPresets(cfg.motorPresets);
  };

  useEffect(() => {
    const load = async () => {
      try {
        const cfg = await getLcmCalculatorConfig();
        populateState(cfg);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") {
    return <Redirect href={"/knowledge/calculator" as never} />;
  }

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/knowledge/calculator" as never);
  };

  const handleAddPreset = () => {
    const hpNum = Number(newHp);
    const flaNum = Number(newFla);
    if (
      !newName.trim() ||
      !Number.isFinite(hpNum) ||
      hpNum <= 0 ||
      !Number.isFinite(flaNum) ||
      flaNum <= 0
    ) {
      showNotice(t("motorPresetsSection"), t("errRequiredField"), "warning");
      return;
    }

    const created: MotorPreset = {
      presetId: `preset_${Date.now()}`,
      name: newName.trim(),
      role: newRole,
      phase: newPhase,
      hp: hpNum,
      nameplateFla: flaNum,
      notes: newNotes.trim(),
    };
    setPresets((prev) => [created, ...prev]);
    setNewName("");
    setNewFla("");
    setNewNotes("");
  };

  const handleRemovePreset = (presetId: string) => {
    setPresets((prev) => prev.filter((p) => p.presetId !== presetId));
  };

  const handleSave = async () => {
    if (!session) return;
    const payload: LcmCalculatorConfig = {
      ...DEFAULT_LCM_CALCULATOR_CONFIG,
      lowVoltageTrip230: Number(lowV230) || 185,
      highVoltageTrip230: Number(highV230) || 265,
      lowVoltageTrip415: Number(lowV415) || 350,
      highVoltageTrip415: Number(highV415) || 460,
      highAmpMultiplierLive: Number(liveHighMult) || 1.25,
      dryRunMultiplierLive: Number(liveDryMult) || 0.52,
      highAmpMultiplierFla: Number(flaHighMult) || 1.22,
      dryRunMultiplierFla: Number(flaDryMult) || 0.48,
      afterLpTripDelay: lpDelay.trim() || "010–015 sec",
      afterHpTripDelay: hpDelay.trim() || "000–002 sec",
      rwpStopAfterLpDelay: rwpStopDelay.trim() || "015–020 S",
      operatingPressureRange: pressureRange.trim() || "8–12 kg/cm²",
      motorPresets: presets,
    };

    setSaving(true);
    try {
      await saveLcmCalculatorConfig(payload, session);
      showNotice(t("calcConfigTitle"), t("calcConfigSavedMsg"), "success");
      handleBack();
    } catch {
      showNotice(t("calcConfigTitle"), t("errNetworkLogin"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    if (!session) return;
    confirmAction(
      t("resetModuleDefaultBtn"),
      t("confirmResetCalcConfig"),
      t("confirm"),
      t("cancel"),
      async () => {
        await saveLcmCalculatorConfig(DEFAULT_LCM_CALCULATOR_CONFIG, session);
        populateState(DEFAULT_LCM_CALCULATOR_CONFIG);
        showNotice(t("calcConfigTitle"), t("calcConfigSavedMsg"), "success");
      },
    );
  };

  return (
    <AppScreen>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t("calcConfigTitle")}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            {t("calcConfigSubtitle")}
          </Text>
        </View>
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
          {/* Voltage Trip Defaults */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("voltageLimitsSection")}
            </Text>
            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <AppInput
                  label="230V P-N Low (V)"
                  value={lowV230}
                  onChangeText={(v) => setLowV230(v.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppInput
                  label="230V P-N High (V)"
                  value={highV230}
                  onChangeText={(v) => setHighV230(v.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                />
              </View>
            </View>

            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <AppInput
                  label="415V L-L Low (V)"
                  value={lowV415}
                  onChangeText={(v) => setLowV415(v.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppInput
                  label="415V L-L High (V)"
                  value={highV415}
                  onChangeText={(v) => setHighV415(v.replace(/\D/g, ""))}
                  keyboardType="number-pad"
                />
              </View>
            </View>
          </AppCard>

          {/* Ampere Multipliers */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("ampMultipliersSection")}
            </Text>
            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <AppInput
                  label="Live High Amp (×)"
                  value={liveHighMult}
                  onChangeText={(v) =>
                    setLiveHighMult(v.replace(/[^0-9.]/g, ""))
                  }
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppInput
                  label="Live Dry Run (×)"
                  value={liveDryMult}
                  onChangeText={(v) =>
                    setLiveDryMult(v.replace(/[^0-9.]/g, ""))
                  }
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <AppInput
                  label="FLA High Amp (×)"
                  value={flaHighMult}
                  onChangeText={(v) =>
                    setFlaHighMult(v.replace(/[^0-9.]/g, ""))
                  }
                  keyboardType="decimal-pad"
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppInput
                  label="FLA Dry Run (×)"
                  value={flaDryMult}
                  onChangeText={(v) => setFlaDryMult(v.replace(/[^0-9.]/g, ""))}
                  keyboardType="decimal-pad"
                />
              </View>
            </View>
          </AppCard>

          {/* Standard Delays & Operating Pressure */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("pressureDelaysSection")}
            </Text>
            <AppInput
              label="After LP Trip Delay"
              value={lpDelay}
              onChangeText={setLpDelay}
            />
            <AppInput
              label="After HP Trip Delay"
              value={hpDelay}
              onChangeText={setHpDelay}
            />
            <AppInput
              label="RWP Stop After LP Delay"
              value={rwpStopDelay}
              onChangeText={setRwpStopDelay}
            />
            <AppInput
              label="Operating Pressure Target"
              value={pressureRange}
              onChangeText={setPressureRange}
            />
          </AppCard>

          {/* Saved Motor Presets Library */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("motorPresetsSection")} ({presets.length})
            </Text>

            {/* Inline Add New Motor Preset */}
            <View
              style={[
                styles.addPresetBox,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            >
              <AppInput
                label="Motor Name"
                value={newName}
                onChangeText={setNewName}
                placeholder={t("presetNamePlaceholder")}
              />

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                PUMP ROLE
              </Text>
              <View style={styles.chipsRow}>
                {(["rwp", "hpp", "both"] as const).map((r) => (
                  <SelectChip
                    key={r}
                    label={r.toUpperCase()}
                    selected={newRole === r}
                    onPress={() => setNewRole(r)}
                  />
                ))}
              </View>

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("motorPhaseLabel")}
              </Text>
              <View style={styles.chipsRow}>
                <SelectChip
                  label={t("phase1Label")}
                  selected={newPhase === "1-phase"}
                  onPress={() => setNewPhase("1-phase")}
                />
                <SelectChip
                  label={t("phase3Label")}
                  selected={newPhase === "3-phase"}
                  onPress={() => setNewPhase("3-phase")}
                />
              </View>

              <View style={styles.row2}>
                <View style={{ flex: 1 }}>
                  <AppInput
                    label="HP"
                    value={newHp}
                    onChangeText={(v) => setNewHp(v.replace(/[^0-9.]/g, ""))}
                    keyboardType="decimal-pad"
                    placeholder="2.0"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <AppInput
                    label="Rated FLA (A)"
                    value={newFla}
                    onChangeText={(v) => setNewFla(v.replace(/[^0-9.]/g, ""))}
                    keyboardType="decimal-pad"
                    placeholder="3.9"
                  />
                </View>
              </View>

              <AppInput
                label="Notes (Optional)"
                value={newNotes}
                onChangeText={setNewNotes}
                placeholder="Capacitor or site note"
              />

              <AppButton
                label={t("addMotorPresetBtn")}
                variant="outline"
                onPress={handleAddPreset}
              />
            </View>

            {/* Existing Presets List */}
            {presets.map((p) => (
              <View
                key={p.presetId}
                style={[
                  styles.presetRow,
                  { borderBottomColor: colors.divider },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: "800" }}>
                    {p.name}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {p.hp} HP • {p.phase} • FLA {p.nameplateFla} A
                  </Text>
                </View>
                <StatusPill label={p.role.toUpperCase()} tone="neutral" />
                <Pressable
                  onPress={() => handleRemovePreset(p.presetId)}
                  style={{ padding: 6 }}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={colors.danger}
                  />
                </Pressable>
              </View>
            ))}
          </AppCard>

          <AppButton label={t("save")} onPress={handleSave} loading={saving} />

          <View style={{ marginTop: 12 }}>
            <AppButton
              label={t("resetModuleDefaultBtn")}
              variant="danger"
              onPress={handleResetDefaults}
            />
          </View>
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
    marginBottom: 14,
  },
  backBtn: { padding: 6 },
  title: { fontSize: 20, fontWeight: "800" },
  sectionTitle: { fontSize: 15.5, fontWeight: "800", marginBottom: 12 },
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
  row2: { flexDirection: "row", gap: 10 },
  addPresetBox: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    marginBottom: 14,
  },
  presetRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
});
