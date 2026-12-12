import {
    AppButton,
    AppCard,
    AppInput,
    AppScreen,
    HeroBanner,
    StatusPill,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { useSync } from "@/context/SyncContext";
import { getTimestampMillis } from "@/services/inventoryService";
import {
    getMaintenanceLogById,
    toggleExpensePaidStatus,
    updateMaintenanceReview,
} from "@/services/maintenanceService";
import { MaintenanceLog } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import {
    Redirect,
    router,
    useFocusEffect,
    useLocalSearchParams,
} from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function MaintenanceDetailScreen() {
  const { maintenanceId } = useLocalSearchParams<{ maintenanceId: string }>();
  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const { pendingQueue } = useSync();

  const isAdmin = session?.role === "admin";
  const [loading, setLoading] = useState(true);
  const [log, setLog] = useState<MaintenanceLog | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [savingReview, setSavingReview] = useState(false);
  const [savingExpense, setSavingExpense] = useState(false);
  const [zoomUri, setZoomUri] = useState<string | null>(null);

  const loadDetail = useCallback(async () => {
    if (!maintenanceId) return;
    setLoading(true);
    try {
      const localPending = pendingQueue.find(
        (p) => p.maintenanceId === maintenanceId,
      );
      if (localPending) {
        setLog(localPending);
        setReviewNote(localPending.reviewNote ?? "");
        return;
      }

      const remote = await getMaintenanceLogById(maintenanceId);
      setLog(remote);
      setReviewNote(remote?.reviewNote ?? "");
    } catch {
      showNotice(t("visitDetailsTitle"), t("errNetworkLogin"), "error");
    } finally {
      setLoading(false);
    }
  }, [maintenanceId, pendingQueue, t]);

  useFocusEffect(
    useCallback(() => {
      void loadDetail();
    }, [loadDetail]),
  );

  if (!session) return <Redirect href="/login" />;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/maintenance" as never);
  };

  const handleReview = async (status: "reviewed" | "correction_required") => {
    if (!log || !session) return;
    setSavingReview(true);
    try {
      await updateMaintenanceReview(
        log.maintenanceId,
        status,
        reviewNote,
        session,
      );
      setLog({
        ...log,
        reviewStatus: status,
        reviewNote: reviewNote.trim(),
        reviewedByName: session.fullName,
      });
      showNotice(t("adminReviewSection"), t("reviewUpdatedMsg"), "success");
    } catch {
      showNotice(t("adminReviewSection"), t("errNetworkLogin"), "error");
    } finally {
      setSavingReview(false);
    }
  };

  const handleTogglePaid = async () => {
    if (!log || !session) return;
    const nextPaid = !log.expensePaidToWorker;
    setSavingExpense(true);
    try {
      await toggleExpensePaidStatus(log.maintenanceId, nextPaid, session);
      setLog({ ...log, expensePaidToWorker: nextPaid });
      showNotice(
        t("adhocExpensesSection"),
        nextPaid ? t("expensePaid") : t("expenseUnpaid"),
        "success",
      );
    } catch {
      showNotice(t("adhocExpensesSection"), t("errNetworkLogin"), "error");
    } finally {
      setSavingExpense(false);
    }
  };

  const formattedTime = log
    ? new Date(
        getTimestampMillis(log.performedAt) || Date.now(),
      ).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  return (
    <AppScreen>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {log?.maintenanceCode ?? t("visitDetailsTitle")}
        </Text>
        {log ? (
          <StatusPill
            label={
              log.syncStatus === "pending_sync"
                ? t("pendingSync")
                : log.reviewStatus === "reviewed"
                  ? t("reviewReviewed")
                  : log.reviewStatus === "correction_required"
                    ? t("reviewCorrection")
                    : t("reviewSubmitted")
            }
            tone={
              log.syncStatus === "pending_sync"
                ? "warning"
                : log.reviewStatus === "reviewed"
                  ? "success"
                  : log.reviewStatus === "correction_required"
                    ? "danger"
                    : "neutral"
            }
          />
        ) : null}
      </View>

      {loading ? (
        <AppCard>
          <ActivityIndicator
            color={colors.primary}
            style={{ marginVertical: 20 }}
          />
        </AppCard>
      ) : !log ? (
        <AppCard>
          <Text style={{ color: colors.textMuted }}>{t("noVisitsYet")}</Text>
        </AppCard>
      ) : (
        <>
          <HeroBanner
            eyebrow={`${log.visitType.toUpperCase()} • ${log.plantType.toUpperCase()}`}
            title={`${log.plantName} — ${log.unitName}`}
            subtitle={`${t("doneBy")}: ${log.performedByName} • ${formattedTime}`}
          />

          {log.syncStatus === "needs_review" ? (
            <View
              style={[styles.alertBox, { backgroundColor: colors.dangerSoft }]}
            >
              <Ionicons name="warning" size={18} color={colors.danger} />
              <Text
                style={{
                  color: colors.danger,
                  fontSize: 12,
                  fontWeight: "700",
                  flex: 1,
                }}
              >
                {t("stockReviewFlagNote")}
              </Text>
            </View>
          ) : null}

          {/* Readings Card */}
          {log.readings ? (
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("readingsSection")}
              </Text>

              <View style={styles.kvRow}>
                <Text style={{ color: colors.textMuted }}>
                  {t("rawTdsLabel")}
                </Text>
                <Text style={[styles.kvVal, { color: colors.text }]}>
                  {log.readings.rawWaterTds} ppm
                </Text>
              </View>

              <View style={styles.kvRow}>
                <Text style={{ color: colors.textMuted }}>
                  {t("productTdsLabel")}
                </Text>
                <Text
                  style={[
                    styles.kvVal,
                    {
                      color: log.readings.isTdsAlert
                        ? colors.danger
                        : colors.success,
                    },
                  ]}
                >
                  {log.readings.productWaterTds} ppm
                </Text>
              </View>

              {log.readings.afterServiceProductTds != null ? (
                <View style={styles.kvRow}>
                  <Text style={{ color: colors.textMuted }}>
                    {t("afterServiceTdsLabel")}
                  </Text>
                  <Text style={[styles.kvVal, { color: colors.primary }]}>
                    {log.readings.afterServiceProductTds} ppm
                  </Text>
                </View>
              ) : null}

              {log.plantType !== "Domestic RO" ? (
                <>
                  {log.readings.roFlowLph != null ? (
                    <View style={styles.kvRow}>
                      <Text style={{ color: colors.textMuted }}>
                        {t("roFlowLabel")} / {t("rejectFlowLabel")}
                      </Text>
                      <Text style={[styles.kvVal, { color: colors.text }]}>
                        {log.readings.roFlowLph} /{" "}
                        {log.readings.rejectFlowLph ?? "--"} LPH
                      </Text>
                    </View>
                  ) : null}

                  {log.readings.runningHours != null ? (
                    <View style={styles.kvRow}>
                      <Text style={{ color: colors.textMuted }}>
                        {t("runningHoursLabel")}
                      </Text>
                      <Text style={[styles.kvVal, { color: colors.text }]}>
                        {log.readings.runningHours} hrs
                      </Text>
                    </View>
                  ) : null}

                  {log.readings.calculatedTotalLitres != null ? (
                    <View style={styles.kvRow}>
                      <Text style={{ color: colors.textMuted }}>
                        {t("calcTotalLitres")} / {t("calcRecovery")}
                      </Text>
                      <Text style={[styles.kvVal, { color: colors.primary }]}>
                        {log.readings.calculatedTotalLitres} L (
                        {log.readings.recoveryPercent ?? "--"}%)
                      </Text>
                    </View>
                  ) : null}

                  {log.readings.inletPressure != null ||
                  log.readings.membranePressure != null ? (
                    <View style={styles.kvRow}>
                      <Text style={{ color: colors.textMuted }}>
                        {t("inletPressureLabel")} / {t("membranePressureLabel")}
                      </Text>
                      <Text
                        style={[
                          styles.kvVal,
                          {
                            color: log.readings.isPressureAlert
                              ? colors.danger
                              : colors.text,
                          },
                        ]}
                      >
                        {log.readings.inletPressure ?? "--"} /{" "}
                        {log.readings.membranePressure ?? "--"} kg/cm²
                      </Text>
                    </View>
                  ) : null}

                  <View style={styles.kvRow}>
                    <Text style={{ color: colors.textMuted }}>
                      {t("panelErrorLabel")}
                    </Text>
                    <Text style={[styles.kvVal, { color: colors.text }]}>
                      {log.readings.panelErrorCode || "None"}
                    </Text>
                  </View>
                </>
              ) : null}

              {log.readings.readingRemarks ? (
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: 12,
                    marginTop: 8,
                  }}
                >
                  {log.readings.readingRemarks}
                </Text>
              ) : null}
            </AppCard>
          ) : null}

          {/* 7-Step Plant Health Checks */}
          {log.plantChecks ? (
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("plantChecksSection")}
              </Text>
              <View style={styles.kvRow}>
                <Text style={{ color: colors.textMuted }}>
                  {t("dosingDrumLabel")}
                </Text>
                <Text style={[styles.kvVal, { color: colors.text }]}>
                  {log.plantChecks.dosingDrumLevel}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={{ color: colors.textMuted }}>
                  {t("dosingAirLockLabel")}
                </Text>
                <Text style={[styles.kvVal, { color: colors.text }]}>
                  {log.plantChecks.dosingPumpAirLock
                    ? t("statusAirBled")
                    : t("statusNoAir")}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={{ color: colors.textMuted }}>
                  {t("dosingSoundLabel")}
                </Text>
                <Text style={[styles.kvVal, { color: colors.text }]}>
                  {log.plantChecks.dosingPumpSoundAndWorking.replace("_", " ")}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={{ color: colors.textMuted }}>
                  {t("autoBackwashLabel")}
                </Text>
                <Text style={[styles.kvVal, { color: colors.text }]}>
                  {log.plantChecks.autoBackwashWorking.replace("_", " ")}
                </Text>
              </View>
              <View style={styles.kvRow}>
                <Text style={{ color: colors.textMuted }}>
                  {t("rawTankLabel")} / {t("productTankLabel")}
                </Text>
                <Text style={[styles.kvVal, { color: colors.text }]}>
                  {log.plantChecks.rawWaterTankStatus} /{" "}
                  {log.plantChecks.productWaterTankStatus}
                </Text>
              </View>
            </AppCard>
          ) : null}

          {/* Device Actions */}
          {log.deviceActions.length > 0 ? (
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("deviceActionsSection")}
              </Text>
              {log.deviceActions.map((act, idx) => (
                <View
                  key={`${act.deviceId}_${act.actionTaken}_${idx}`}
                  style={[
                    styles.listRow,
                    { borderBottomColor: colors.divider },
                  ]}
                >
                  <Text
                    style={{
                      color: colors.text,
                      fontWeight: "700",
                      flex: 1,
                    }}
                  >
                    {act.deviceLabel}
                  </Text>
                  <StatusPill label={act.actionTaken} tone="success" />
                </View>
              ))}
            </AppCard>
          ) : null}

          {/* Replaced Parts */}
          {log.partsUsed.length > 0 ? (
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("partsUsedSection")}
              </Text>
              {log.partsUsed.map((part, idx) => (
                <View
                  key={`${part.itemId}_${idx}`}
                  style={[
                    styles.listRow,
                    { borderBottomColor: colors.divider },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: "700" }}>
                      {part.itemName} ({part.quantity} {part.unit})
                    </Text>
                    {part.deviceLabel ? (
                      <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                        {part.deviceLabel}
                      </Text>
                    ) : null}
                  </View>
                  <StatusPill
                    label={
                      part.stockSyncFlag === "deducted"
                        ? "Deducted"
                        : part.stockSyncFlag === "pending"
                          ? t("pendingSync")
                          : "Check Stock"
                    }
                    tone={
                      part.stockSyncFlag === "deducted"
                        ? "success"
                        : part.stockSyncFlag === "pending"
                          ? "warning"
                          : "danger"
                    }
                  />
                </View>
              ))}
            </AppCard>
          ) : null}

          {/* Ad-Hoc Expenses & Settlement */}
          {log.adhocExpenses.length > 0 ? (
            <AppCard>
              <View style={styles.rowBetween}>
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: colors.text, marginBottom: 0 },
                  ]}
                >
                  {t("adhocExpensesSection")}
                </Text>
                <StatusPill
                  label={
                    log.expensePaidToWorker
                      ? t("expensePaid")
                      : t("expenseUnpaid")
                  }
                  tone={log.expensePaidToWorker ? "success" : "warning"}
                />
              </View>

              {log.adhocExpenses.map((exp, idx) => (
                <View
                  key={`${exp.title}_${idx}`}
                  style={[
                    styles.listRow,
                    { borderBottomColor: colors.divider },
                  ]}
                >
                  <Text style={{ color: colors.text, flex: 1 }}>
                    {exp.title}
                  </Text>
                  <Text style={{ color: colors.text, fontWeight: "800" }}>
                    ₹{exp.amountInr}
                  </Text>
                </View>
              ))}

              <View style={[styles.kvRow, { marginTop: 10 }]}>
                <Text style={{ color: colors.text, fontWeight: "800" }}>
                  {t("totalExpenseLabel")}
                </Text>
                <Text
                  style={{
                    color: colors.primary,
                    fontWeight: "800",
                    fontSize: 16,
                  }}
                >
                  ₹{log.totalAdhocExpenseInr}
                </Text>
              </View>

              {isAdmin && log.syncStatus !== "pending_sync" ? (
                <View style={{ marginTop: 12 }}>
                  <AppButton
                    label={
                      log.expensePaidToWorker
                        ? t("expenseUnpaid")
                        : t("markExpensePaid")
                    }
                    variant={log.expensePaidToWorker ? "outline" : "primary"}
                    loading={savingExpense}
                    onPress={() => void handleTogglePaid()}
                  />
                </View>
              ) : null}
            </AppCard>
          ) : null}

          {/* Work & Problem Notes */}
          {log.problemDescription || log.workPerformed ? (
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("workNotesSection")}
              </Text>
              {log.problemDescription ? (
                <View style={{ marginBottom: 8 }}>
                  <Text
                    style={{
                      color: colors.textMuted,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    {t("problemDescLabel")}
                  </Text>
                  <Text style={{ color: colors.text, marginTop: 2 }}>
                    {log.problemDescription}
                  </Text>
                </View>
              ) : null}
              {log.workPerformed ? (
                <View>
                  <Text
                    style={{
                      color: colors.textMuted,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    {t("workPerformedLabel")}
                  </Text>
                  <Text style={{ color: colors.text, marginTop: 2 }}>
                    {log.workPerformed}
                  </Text>
                </View>
              ) : null}
            </AppCard>
          ) : null}

          {/* Photos */}
          {log.photos.length > 0 ? (
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("photosSection")}
              </Text>
              <View style={styles.photoRow}>
                {log.photos.map((p, idx) => (
                  <Pressable
                    key={`${p.tag}_${idx}`}
                    onPress={() => setZoomUri(p.url)}
                    style={[styles.photoCard, { borderColor: colors.border }]}
                  >
                    <Image
                      source={{ uri: p.url }}
                      style={{ width: "100%", height: 120 }}
                      contentFit="cover"
                    />
                    <Text
                      style={{
                        color: colors.text,
                        fontSize: 11,
                        fontWeight: "700",
                        padding: 6,
                        textAlign: "center",
                      }}
                    >
                      {p.tag}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </AppCard>
          ) : null}

          {/* Admin Review Panel (or Worker Read-Only Review Note) */}
          {isAdmin && log.syncStatus !== "pending_sync" ? (
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("adminReviewSection")}
              </Text>
              <AppInput
                label={t("reviewNotePlaceholder")}
                value={reviewNote}
                onChangeText={setReviewNote}
                placeholder={t("reviewNotePlaceholder")}
                multiline
              />
              <View style={styles.btnRow}>
                <View style={{ flex: 1 }}>
                  <AppButton
                    label={t("markReviewedBtn")}
                    loading={savingReview}
                    onPress={() => void handleReview("reviewed")}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <AppButton
                    label={t("flagCorrectionBtn")}
                    variant="danger"
                    loading={savingReview}
                    onPress={() => void handleReview("correction_required")}
                  />
                </View>
              </View>
            </AppCard>
          ) : log.reviewNote ? (
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("adminReviewSection")}
              </Text>
              <Text style={{ color: colors.text }}>{log.reviewNote}</Text>
            </AppCard>
          ) : null}
        </>
      )}

      {/* Full-Screen Photo Zoom Modal */}
      <Modal
        visible={Boolean(zoomUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomUri(null)}
      >
        <Pressable onPress={() => setZoomUri(null)} style={styles.zoomBackdrop}>
          {zoomUri ? (
            <Image
              source={{ uri: zoomUri }}
              style={{ width: "100%", height: "75%" }}
              contentFit="contain"
            />
          ) : null}
        </Pressable>
      </Modal>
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
  alertBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: "800", marginBottom: 10 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 5,
    gap: 10,
  },
  kvVal: { fontWeight: "800", fontSize: 13 },
  listRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
    borderBottomWidth: 1,
    gap: 8,
  },
  photoRow: { flexDirection: "row", gap: 10 },
  photoCard: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  btnRow: { flexDirection: "row", gap: 10 },
  zoomBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.92)",
    justifyContent: "center",
    alignItems: "center",
    padding: 16,
  },
});
