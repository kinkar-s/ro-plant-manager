import {
    AppButton,
    AppCard,
    AppInput,
    AppScreen,
    SelectChip,
    StatusPill,
} from "@/components/ui/BaseUI";
import { AppLanguage, LANGUAGES } from "@/constants/i18n";
import {
    DEFAULT_TRAINING_MODULE_IDS,
    getLocalizedText,
} from "@/constants/trainingGuideData";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    deleteCustomTrainingModule,
    getMergedTrainingModules,
    resetTrainingModuleToDefault,
    saveTrainingModuleOverride,
} from "@/services/trainingService";
import {
    LocalizedText,
    TrainingAccent,
    TrainingContentBlock,
    TrainingModule,
    TrainingSection,
} from "@/types/models";
import { confirmAction, showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

const ACCENT_OPTIONS: TrainingAccent[] = [
  "blue",
  "teal",
  "emerald",
  "amber",
  "rose",
  "indigo",
];

const EMPTY_LOC = (): LocalizedText => ({ en: "", hi: "", gu: "" });

interface SectionDraft {
  sectionId: string;
  title: LocalizedText;
  preservedBlocks: TrainingContentBlock[];
  bodyLines: LocalizedText;
  bulletsHeading?: LocalizedText;
  warningTitle: LocalizedText;
  warningBody: LocalizedText;
  warningTone: "danger" | "warning" | "info" | "success";
}

function sectionToDraft(sec: TrainingSection): SectionDraft {
  const preservedBlocks: TrainingContentBlock[] = [];
  const enLines: string[] = [];
  const hiLines: string[] = [];
  const guLines: string[] = [];
  let bulletsHeading: LocalizedText | undefined;
  let warningTitle = EMPTY_LOC();
  let warningBody = EMPTY_LOC();
  let warningTone: SectionDraft["warningTone"] = "warning";
  let capturedCallout = false;

  for (const block of sec.blocks) {
    if (
      block.type === "kv" ||
      block.type === "steps" ||
      block.type === "logsheet"
    ) {
      preservedBlocks.push(block);
    } else if (block.type === "text") {
      enLines.push(block.body.en);
      hiLines.push(block.body.hi);
      guLines.push(block.body.gu);
    } else if (block.type === "bullets") {
      if (block.heading && !bulletsHeading) bulletsHeading = block.heading;
      block.items.forEach((item) => {
        enLines.push(item.en);
        hiLines.push(item.hi);
        guLines.push(item.gu);
      });
    } else if (block.type === "callout" && !capturedCallout) {
      capturedCallout = true;
      warningTone = block.tone;
      warningTitle = { ...block.title };
      warningBody = { ...block.body };
    } else {
      preservedBlocks.push(block);
    }
  }

  return {
    sectionId: sec.sectionId,
    title: { ...sec.title },
    preservedBlocks,
    bodyLines: {
      en: enLines.join("\n"),
      hi: hiLines.join("\n"),
      gu: guLines.join("\n"),
    },
    bulletsHeading,
    warningTitle,
    warningBody,
    warningTone,
  };
}

function draftToSection(draft: SectionDraft, idx: number): TrainingSection {
  const blocks: TrainingContentBlock[] = [...draft.preservedBlocks];

  const enArr = draft.bodyLines.en
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const hiArr = draft.bodyLines.hi
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const guArr = draft.bodyLines.gu
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const maxLines = Math.max(enArr.length, hiArr.length, guArr.length);
  if (maxLines === 1) {
    const fallback = enArr[0] || hiArr[0] || guArr[0] || "";
    blocks.push({
      id: `${draft.sectionId}_txt_${idx}`,
      type: "text",
      heading: draft.bulletsHeading,
      body: {
        en: enArr[0] || fallback,
        hi: hiArr[0] || fallback,
        gu: guArr[0] || fallback,
      },
    });
  } else if (maxLines > 1) {
    const items: LocalizedText[] = [];
    for (let i = 0; i < maxLines; i++) {
      const fb = enArr[i] || hiArr[i] || guArr[i] || "";
      items.push({
        en: enArr[i] || fb,
        hi: hiArr[i] || fb,
        gu: guArr[i] || fb,
      });
    }
    blocks.push({
      id: `${draft.sectionId}_bul_${idx}`,
      type: "bullets",
      heading: draft.bulletsHeading,
      items,
    });
  }

  const hasWarning =
    draft.warningBody.en.trim() ||
    draft.warningBody.hi.trim() ||
    draft.warningBody.gu.trim();
  if (hasWarning) {
    const fbBody =
      draft.warningBody.en.trim() ||
      draft.warningBody.hi.trim() ||
      draft.warningBody.gu.trim();
    const fbTitle =
      draft.warningTitle.en.trim() ||
      draft.warningTitle.hi.trim() ||
      draft.warningTitle.gu.trim() ||
      "Safety Note";

    blocks.push({
      id: `${draft.sectionId}_warn_${idx}`,
      type: "callout",
      tone: draft.warningTone,
      title: {
        en: draft.warningTitle.en.trim() || fbTitle,
        hi: draft.warningTitle.hi.trim() || fbTitle,
        gu: draft.warningTitle.gu.trim() || fbTitle,
      },
      body: {
        en: draft.warningBody.en.trim() || fbBody,
        hi: draft.warningBody.hi.trim() || fbBody,
        gu: draft.warningBody.gu.trim() || fbBody,
      },
    });
  }

  const fbTitle =
    draft.title.en.trim() ||
    draft.title.hi.trim() ||
    draft.title.gu.trim() ||
    `Section ${idx + 1}`;

  return {
    sectionId: draft.sectionId,
    title: {
      en: draft.title.en.trim() || fbTitle,
      hi: draft.title.hi.trim() || fbTitle,
      gu: draft.title.gu.trim() || fbTitle,
    },
    blocks,
  };
}

export default function TrainingModuleEditorScreen() {
  const { moduleId } = useLocalSearchParams<{ moduleId?: string }>();
  const isEdit = Boolean(moduleId);

  const { session, isOnline } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editLang, setEditLang] = useState<AppLanguage>("en");

  const [existingMeta, setExistingMeta] = useState<TrainingModule | null>(null);
  const [orderNum, setOrderNum] = useState("11");
  const [accent, setAccent] = useState<TrainingAccent>("blue");
  const [title, setTitle] = useState<LocalizedText>(EMPTY_LOC());
  const [subtitle, setSubtitle] = useState<LocalizedText>(EMPTY_LOC());
  const [sections, setSections] = useState<SectionDraft[]>([
    {
      sectionId: `sec_${Date.now()}`,
      title: EMPTY_LOC(),
      preservedBlocks: [],
      bodyLines: EMPTY_LOC(),
      warningTitle: EMPTY_LOC(),
      warningBody: EMPTY_LOC(),
      warningTone: "warning",
    },
  ]);

  useEffect(() => {
    const load = async () => {
      try {
        const allMods = await getMergedTrainingModules(isOnline);
        if (isEdit && moduleId) {
          const found = allMods.find((m) => m.moduleId === moduleId) ?? null;
          if (found) {
            setExistingMeta(found);
            setOrderNum(String(found.order));
            setAccent(found.accent);
            setTitle({ ...found.title });
            setSubtitle({ ...found.subtitle });
            setSections(found.sections.map(sectionToDraft));
          }
        } else {
          const maxOrder = allMods.reduce(
            (max, m) => Math.max(max, m.order),
            10,
          );
          setOrderNum(String(maxOrder + 1));
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [isEdit, moduleId, isOnline]);

  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") return <Redirect href={"/knowledge" as never} />;

  const isDefaultModule = Boolean(
    moduleId && DEFAULT_TRAINING_MODULE_IDS.has(moduleId),
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/knowledge" as never);
  };

  const addNewSection = () => {
    setSections((prev) => [
      ...prev,
      {
        sectionId: `sec_${Date.now()}_${prev.length + 1}`,
        title: EMPTY_LOC(),
        preservedBlocks: [],
        bodyLines: EMPTY_LOC(),
        warningTitle: EMPTY_LOC(),
        warningBody: EMPTY_LOC(),
        warningTone: "warning",
      },
    ]);
  };

  const updateSectionField = (
    idx: number,
    field: "title" | "bodyLines" | "warningTitle" | "warningBody",
    value: string,
  ) => {
    setSections((prev) =>
      prev.map((sec, i) =>
        i === idx
          ? { ...sec, [field]: { ...sec[field], [editLang]: value } }
          : sec,
      ),
    );
  };

  const updateSectionTone = (
    idx: number,
    tone: SectionDraft["warningTone"],
  ) => {
    setSections((prev) =>
      prev.map((sec, i) => (i === idx ? { ...sec, warningTone: tone } : sec)),
    );
  };

  const removeSection = (idx: number) => {
    setSections((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (!title.en.trim()) {
      showNotice(t("trainingHubTitle"), t("errRequiredField"), "warning");
      return;
    }

    const parsedOrder = Math.max(1, Number(orderNum) || 11);
    const finalModuleId = moduleId ?? `custom_${Date.now()}`;

    const cleanTitle: LocalizedText = {
      en: title.en.trim(),
      hi: title.hi.trim() || title.en.trim(),
      gu: title.gu.trim() || title.en.trim(),
    };
    const cleanSubtitle: LocalizedText = {
      en: subtitle.en.trim(),
      hi: subtitle.hi.trim() || subtitle.en.trim(),
      gu: subtitle.gu.trim() || subtitle.en.trim(),
    };

    const builtSections = sections
      .map(draftToSection)
      .filter((s) => s.blocks.length > 0 || s.title.en.trim().length > 0);

    const payload: TrainingModule = {
      moduleId: finalModuleId,
      order: parsedOrder,
      icon: existingMeta?.icon ?? "book-outline",
      accent,
      badgeLabel: existingMeta?.badgeLabel ?? {
        en: `Module ${parsedOrder}`,
        hi: `मॉड्यूल ${parsedOrder}`,
        gu: `મોડ્યુલ ${parsedOrder}`,
      },
      title: cleanTitle,
      subtitle: cleanSubtitle,
      sections: builtSections,
    };

    setSaving(true);
    try {
      await saveTrainingModuleOverride(payload, session);
      showNotice(t("trainingHubTitle"), t("moduleSavedMsg"), "success");
      handleBack();
    } catch {
      showNotice(t("trainingHubTitle"), t("errNetworkLogin"), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefault = () => {
    if (!moduleId || !session) return;
    confirmAction(
      t("resetModuleDefaultBtn"),
      t("confirmResetModule"),
      t("confirm"),
      t("cancel"),
      async () => {
        await resetTrainingModuleToDefault(moduleId, session);
        showNotice(t("trainingHubTitle"), t("moduleResetMsg"), "success");
        handleBack();
      },
    );
  };

  const handleDeleteCustom = () => {
    if (!moduleId || !session) return;
    confirmAction(
      t("deleteUser"),
      t("confirmDeleteModule"),
      t("deleteUser"),
      t("cancel"),
      async () => {
        await deleteCustomTrainingModule(moduleId, session);
        showNotice(t("trainingHubTitle"), t("savedSuccessfully"), "success");
        router.replace("/knowledge" as never);
      },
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
          {isEdit ? t("editTrainingModuleBtn") : t("addTrainingModuleBtn")}
        </Text>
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
          {/* Module Titles & Summaries (EN / HI / GU) */}
          <AppCard>
            <AppInput
              label={t("editorModuleTitleEn")}
              value={title.en}
              onChangeText={(v) => setTitle((p) => ({ ...p, en: v }))}
              placeholder="e.g. Site UV Sterilizer & Ozonator SOP"
            />
            <AppInput
              label={t("editorModuleTitleHi")}
              value={title.hi}
              onChangeText={(v) => setTitle((p) => ({ ...p, hi: v }))}
              placeholder="हिंदी शीर्षक (वैकल्पिक — खाली रहने पर English दिखेगा)"
            />
            <AppInput
              label={t("editorModuleTitleGu")}
              value={title.gu}
              onChangeText={(v) => setTitle((p) => ({ ...p, gu: v }))}
              placeholder="ગુજરાતી શીર્ષક (વૈકલ્પિક)"
            />

            <AppInput
              label={t("editorModuleSubEn")}
              value={subtitle.en}
              onChangeText={(v) => setSubtitle((p) => ({ ...p, en: v }))}
              placeholder="Short 1-line summary for card preview"
            />
            <AppInput
              label={t("editorModuleSubHi")}
              value={subtitle.hi}
              onChangeText={(v) => setSubtitle((p) => ({ ...p, hi: v }))}
              placeholder="संक्षिप्त विवरण (वैकल्पिक)"
            />
            <AppInput
              label={t("editorModuleSubGu")}
              value={subtitle.gu}
              onChangeText={(v) => setSubtitle((p) => ({ ...p, gu: v }))}
              placeholder="ટૂંકી વિગત (વૈકલ્પિક)"
            />

            <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
              CARD ACCENT COLOR
            </Text>
            <View style={styles.chipsRow}>
              {ACCENT_OPTIONS.map((a) => (
                <SelectChip
                  key={a}
                  label={a.toUpperCase()}
                  selected={accent === a}
                  onPress={() => setAccent(a)}
                />
              ))}
            </View>
          </AppCard>

          {/* Language Switcher for Section Editing */}
          <AppCard style={{ paddingVertical: 12 }}>
            <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
              EDITING SECTIONS LANGUAGE
            </Text>
            <View style={styles.chipsRow}>
              {LANGUAGES.map((item) => (
                <SelectChip
                  key={item.code}
                  label={item.nativeLabel}
                  selected={editLang === item.code}
                  onPress={() => setEditLang(item.code)}
                />
              ))}
            </View>
          </AppCard>

          {/* Sections List */}
          {sections.map((sec, idx) => (
            <AppCard key={sec.sectionId}>
              <View style={styles.rowBetween}>
                <Text style={[styles.secIdxTitle, { color: colors.primary }]}>
                  #{idx + 1} •{" "}
                  {getLocalizedText(sec.title, editLang) ||
                    t("sectionTitleLabel")}
                </Text>
                {sec.preservedBlocks.length === 0 && sections.length > 1 ? (
                  <Pressable onPress={() => removeSection(idx)}>
                    <Ionicons
                      name="trash-outline"
                      size={18}
                      color={colors.danger}
                    />
                  </Pressable>
                ) : null}
              </View>

              {sec.preservedBlocks.length > 0 ? (
                <View style={{ marginBottom: 10, alignSelf: "flex-start" }}>
                  <StatusPill
                    label={`Built-in tables/steps preserved (${sec.preservedBlocks.length})`}
                    tone="success"
                  />
                </View>
              ) : null}

              <AppInput
                label={`${t("sectionTitleLabel")} (${editLang.toUpperCase()})`}
                value={sec.title[editLang]}
                onChangeText={(v) => updateSectionField(idx, "title", v)}
                placeholder="Section heading"
              />

              <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
                {t("sectionBodyLabel")} ({editLang.toUpperCase()})
              </Text>
              <TextInput
                value={sec.bodyLines[editLang]}
                onChangeText={(v) => updateSectionField(idx, "bodyLines", v)}
                placeholder="Enter details or bullet points (one per line)..."
                placeholderTextColor={colors.textMuted}
                multiline
                style={[
                  styles.textarea,
                  {
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />

              <Text
                style={[
                  styles.keyLabel,
                  { color: colors.textMuted, marginTop: 12 },
                ]}
              >
                {t("dangerWarningLabel")} ({editLang.toUpperCase()})
              </Text>
              <View style={[styles.chipsRow, { marginBottom: 8 }]}>
                {(["warning", "danger", "info", "success"] as const).map(
                  (tone) => (
                    <SelectChip
                      key={tone}
                      label={tone.toUpperCase()}
                      selected={sec.warningTone === tone}
                      onPress={() => updateSectionTone(idx, tone)}
                    />
                  ),
                )}
              </View>
              <AppInput
                label={`Warning Title (${editLang.toUpperCase()})`}
                value={sec.warningTitle[editLang]}
                onChangeText={(v) => updateSectionField(idx, "warningTitle", v)}
                placeholder="e.g. SAFETY WARNING (Optional)"
              />
              <TextInput
                value={sec.warningBody[editLang]}
                onChangeText={(v) => updateSectionField(idx, "warningBody", v)}
                placeholder="Optional warning or safety note..."
                placeholderTextColor={colors.textMuted}
                multiline
                style={[
                  styles.textarea,
                  {
                    height: 82,
                    backgroundColor: colors.inputBg,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </AppCard>
          ))}

          <View style={{ marginBottom: 14 }}>
            <AppButton
              label={t("addSectionBtn")}
              variant="outline"
              onPress={addNewSection}
            />
          </View>

          <AppButton label={t("save")} onPress={handleSave} loading={saving} />

          {/* Reset Default or Delete Custom Module */}
          {isEdit && isDefaultModule && existingMeta?.isEditedOverride ? (
            <View style={{ marginTop: 12 }}>
              <AppButton
                label={t("resetModuleDefaultBtn")}
                variant="danger"
                onPress={handleResetDefault}
              />
            </View>
          ) : null}

          {isEdit && !isDefaultModule ? (
            <View style={{ marginTop: 12 }}>
              <AppButton
                label={t("deleteUser")}
                variant="danger"
                onPress={handleDeleteCustom}
              />
            </View>
          ) : null}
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
  title: { flex: 1, fontSize: 20, fontWeight: "800" },
  keyLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.55,
    marginBottom: 6,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 4,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  secIdxTitle: { fontSize: 14, fontWeight: "800", flex: 1 },
  textarea: {
    minHeight: 110,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    lineHeight: 20,
    textAlignVertical: "top",
  },
});
