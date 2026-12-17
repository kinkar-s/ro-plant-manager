import {
  AppButton,
  AppCard,
  IconCircle,
  SelectChip,
  StatusPill,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { useSync } from "@/context/SyncContext";
import {
  fetchAndCacheWorkerAssets,
  getAllPlants,
  getCachedWorkerAssets,
  getUnitsByPlant,
} from "@/services/assetService";
import { getTimestampMillis } from "@/services/inventoryService";
import {
  getAllMaintenanceLogs,
  getMaintenanceLogsByWorker,
  getSharedLatestVisitsByUnit,
} from "@/services/maintenanceService";
import { MaintenanceLog, Plant, PlantUnit } from "@/types/models";
import { getCardAccents } from "@/constants/theme";
import { confirmAction, showNotice } from "@/utils/alerts";
import { getLocalDateString } from "@/utils/roCalculations";
import {
  buildLatestVisitsByUnit,
  compareByScheduleUrgency,
  evaluateMaintenanceSchedule,
  formatScheduleFrequency,
  formatShortYmd,
  getScheduleAlertVisual,
  LatestVisitRecord,
  MaintenanceScheduleInfo,
  summarizePlantUnitsSchedule,
} from "@/utils/maintenanceSchedule";
import { Ionicons } from "@expo/vector-icons";
import {
  Redirect,
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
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

type HubTab = "units" | "history";
type HistoryFilter =
  | "all"
  | "readings"
  | "maintenance"
  | "tds_alert"
  | "expenses"
  | "pending_review";

interface UnitWithPlant {
  plant: Plant;
  unit: PlantUnit;
}

export default function MaintenanceHubScreen() {
  const { session, isOnline } = useAuth();
  const { colors, isDark } = useAppTheme();
  const { t } = useI18n();
  const { pendingQueue, pendingCount, syncing, syncNow } = useSync();
  const { tab } = useLocalSearchParams<{ tab?: string }>();

  const isAdmin = session?.role === "admin";
  const [hubTab, setHubTab] = useState<HubTab>(
    tab === "history" || tab === "units" ? tab : "units",
  );
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>("all");
  const [scheduleFilter, setScheduleFilter] = useState<
    "all" | "due_now" | "tomorrow"
  >("all");
  const [search, setSearch] = useState("");

  const [unitsList, setUnitsList] = useState<UnitWithPlant[]>([]);
  const [remoteLogs, setRemoteLogs] = useState<MaintenanceLog[]>([]);
  const [sharedLatestByUnit, setSharedLatestByUnit] = useState<
    Record<string, LatestVisitRecord>
  >({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const todayStr = getLocalDateString();
  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!session || session.role === "store_manager") return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        if (isAdmin) {
          const [allPlants, logs, shared] = await Promise.all([
            getAllPlants(),
            getAllMaintenanceLogs(),
            getSharedLatestVisitsByUnit(undefined, isOnline),
          ]);
          const activePlants = allPlants.filter((p) => p.status !== "inactive");
          const unitGroups = await Promise.all(
            activePlants.map(async (plant) => {
              const units = await getUnitsByPlant(plant.plantId);
              return units
                .filter((u) => u.status !== "inactive")
                .map((unit) => ({ plant, unit }));
            }),
          );
          setUnitsList(unitGroups.flat());
          setRemoteLogs(logs);
          setSharedLatestByUnit(shared.latestByUnit);
        } else {
          if (isOnline) {
            const [cached, logs] = await Promise.all([
              fetchAndCacheWorkerAssets(session.userId),
              getMaintenanceLogsByWorker(session.userId),
            ]);
            const flat: UnitWithPlant[] = cached.plants.flatMap((plant) =>
              (cached.unitsByPlantId[plant.plantId] ?? [])
                .filter((u) => u.status !== "inactive")
                .map((unit) => ({ plant, unit })),
            );
            setUnitsList(flat);
            setRemoteLogs(logs);
            const shared = await getSharedLatestVisitsByUnit(
              cached.plants.map((p) => p.plantId),
              true,
            );
            setSharedLatestByUnit(shared.latestByUnit);
          } else {
            const cached = await getCachedWorkerAssets();
            const flat: UnitWithPlant[] = (cached?.plants ?? []).flatMap(
              (plant) =>
                (cached?.unitsByPlantId[plant.plantId] ?? [])
                  .filter((u) => u.status !== "inactive")
                  .map((unit) => ({ plant, unit })),
            );
            setUnitsList(flat);
            const plantIds = (cached?.plants ?? []).map((p) => p.plantId);
            const shared = await getSharedLatestVisitsByUnit(plantIds, false);
            setSharedLatestByUnit(shared.latestByUnit);
          }
        }
      } catch {
        if (!isAdmin) {
          const cached = await getCachedWorkerAssets();
          const flat: UnitWithPlant[] = (cached?.plants ?? []).flatMap(
            (plant) =>
              (cached?.unitsByPlantId[plant.plantId] ?? []).map((unit) => ({
                plant,
                unit,
              })),
          );
          setUnitsList(flat);
        } else {
          showNotice(t("tabMaintenance"), t("errNetworkLogin"), "error");
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [session, isAdmin, isOnline, t],
  );

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );


  // Merge pending offline visits + synced Firestore logs without duplicates
  const allLogs = useMemo(() => {
    const map = new Map<string, MaintenanceLog>();
    remoteLogs.forEach((l) => map.set(l.maintenanceId, l));
    pendingQueue.forEach((p) => map.set(p.maintenanceId, p));
    return Array.from(map.values()).sort(
      (a, b) =>
        getTimestampMillis(b.performedAt) - getTimestampMillis(a.performedAt),
    );
  }, [remoteLogs, pendingQueue]);

  const plants = useMemo(() => {
    const map = new Map<string, Plant>();
    unitsList.forEach(({ plant }) => map.set(plant.plantId, plant));
    return Array.from(map.values());
  }, [unitsList]);

  const mergedLatestByUnit = useMemo(
    () => buildLatestVisitsByUnit([], pendingQueue, sharedLatestByUnit),
    [pendingQueue, sharedLatestByUnit],
  );

  const scheduleByPlantId = useMemo(() => {
    const map: Record<string, MaintenanceScheduleInfo> = {};
    plants.forEach((plant) => {
      map[plant.plantId] = summarizePlantUnitsSchedule(
        plant,
        unitsList
          .filter((item) => item.plant.plantId === plant.plantId)
          .map((item) => item.unit),
        mergedLatestByUnit,
      );
    });
    return map;
  }, [plants, unitsList, mergedLatestByUnit]);

  const dueNowCount = useMemo(
    () => plants.filter((p) => scheduleByPlantId[p.plantId]?.isUrgent).length,
    [plants, scheduleByPlantId],
  );

  const dueTomorrowCount = useMemo(
    () =>
      plants.filter(
        (p) => scheduleByPlantId[p.plantId]?.status === "due_tomorrow",
      ).length,
    [plants, scheduleByPlantId],
  );

  const loggedTodayUnitIds = useMemo(() => {
    const set = new Set<string>();
    unitsList.forEach(({ plant, unit }) => {
      const info = evaluateMaintenanceSchedule(
        plant,
        mergedLatestByUnit[unit.unitId] ?? null,
        unit.unitId,
      );
      if (info.isDoneForCycle) set.add(unit.unitId);
    });
    return set;
  }, [unitsList, mergedLatestByUnit]);

  const stats = useMemo(() => {
    const logged = unitsList.filter((item) =>
      loggedTodayUnitIds.has(item.unit.unitId),
    ).length;
    return {
      loggedToday: logged,
      pendingToday: Math.max(0, unitsList.length - logged),
    };
  }, [unitsList, loggedTodayUnitIds]);

  const filteredUnits = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unitsList
      .filter(({ plant, unit }) => {
        const sched = scheduleByPlantId[plant.plantId];
        if (scheduleFilter === "due_now" && !sched?.isUrgent) return false;
        if (scheduleFilter === "tomorrow" && sched?.status !== "due_tomorrow")
          return false;
        if (!q) return true;
        return (
          plant.plantName.toLowerCase().includes(q) ||
          plant.clientName.toLowerCase().includes(q) ||
          plant.locationName.toLowerCase().includes(q) ||
          unit.unitName.toLowerCase().includes(q) ||
          unit.unitCode.toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((a, b) => {
        const infoA = scheduleByPlantId[a.plant.plantId];
        const infoB = scheduleByPlantId[b.plant.plantId];
        if (infoA && infoB) {
          const diff = compareByScheduleUrgency(infoA, infoB);
          if (diff !== 0) return diff;
        }
        return a.plant.plantName.localeCompare(b.plant.plantName);
      });
  }, [unitsList, search, scheduleByPlantId, scheduleFilter]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allLogs.filter((log) => {
      if (historyFilter === "readings" && !log.hasReadings) return false;
      if (historyFilter === "maintenance" && !log.hasMaintenanceWork)
        return false;
      if (
        historyFilter === "tds_alert" &&
        !(log.readings?.isTdsAlert || log.readings?.isPressureAlert)
      ) {
        return false;
      }
      if (historyFilter === "expenses" && !(log.totalAdhocExpenseInr > 0))
        return false;
      if (
        historyFilter === "pending_review" &&
        log.reviewStatus !== "submitted" &&
        log.syncStatus !== "needs_review"
      ) {
        return false;
      }

      if (!q) return true;
      return (
        log.plantName.toLowerCase().includes(q) ||
        log.unitName.toLowerCase().includes(q) ||
        log.visitType.toLowerCase().includes(q) ||
        log.performedByName.toLowerCase().includes(q) ||
        (log.maintenanceCode ?? "").toLowerCase().includes(q)
      );
    });
  }, [allLogs, historyFilter, search]);

  if (!session) return <Redirect href="/login" />;
  if (session.role === "store_manager") return <Redirect href="/(tabs)/home" />;

  const handleOpenLogVisit = (plant: Plant, unit: PlantUnit) => {
    const navigateToForm = () => {
      router.push({
        pathname: "/maintenance/log-visit",
        params: { plantId: plant.plantId, unitId: unit.unitId },
      } as never);
    };

    if (loggedTodayUnitIds.has(unit.unitId)) {
      confirmAction(
        t("duplicateVisitTitle"),
        t("duplicateVisitMsg"),
        t("confirm"),
        t("cancel"),
        navigateToForm,
      );
      return;
    }

    navigateToForm();
  };

  const handleManualSync = async () => {
    if (!isOnline) {
      showNotice(t("pendingSync"), t("offline"), "warning");
      return;
    }
    const res = await syncNow();
    if (res.syncedCount > 0) {
      showNotice(
        t("syncNow"),
        `${t("syncCompleteMsg")} (${res.syncedCount})`,
        "success",
      );
      void loadData(true);
    } else if (res.failedCount > 0) {
      showNotice(t("syncNow"), t("errNetworkLogin"), "error");
    }
  };

  const formatVisitDate = (log: MaintenanceLog) => {
    const ms = getTimestampMillis(log.performedAt);
    if (!ms) return log.maintenanceDate;
    return new Date(ms).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getLogStatusPill = (log: MaintenanceLog) => {
    if (log.syncStatus === "pending_sync") {
      return { label: t("pendingSync"), tone: "warning" as const };
    }
    if (log.syncStatus === "needs_review") {
      return { label: t("reviewCorrection"), tone: "danger" as const };
    }
    if (log.reviewStatus === "reviewed") {
      return { label: t("reviewReviewed"), tone: "success" as const };
    }
    if (log.reviewStatus === "correction_required") {
      return { label: t("reviewCorrection"), tone: "danger" as const };
    }
    return { label: t("reviewSubmitted"), tone: "neutral" as const };
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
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
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("tabMaintenance")}
            </Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              {todayStr} • {allLogs.length} {t("visitHistory")}
            </Text>
          </View>
          <StatusPill
            label={isOnline ? t("online") : t("offline")}
            tone={isOnline ? "success" : "warning"}
          />
        </View>

        {/* Offline Pending Sync Banner */}
        {pendingCount > 0 ? (
          <AppCard
            style={{
              backgroundColor: colors.warningSoft,
              borderColor: colors.warning,
              padding: 14,
            }}
          >
            <View style={styles.syncRow}>
              <Ionicons
                name="cloud-upload-outline"
                size={22}
                color={colors.warning}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: colors.warning,
                    fontWeight: "800",
                    fontSize: 14,
                  }}
                >
                  {pendingCount} {t("pendingSync")}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {isOnline ? t("syncNow") : t("offline")}
                </Text>
              </View>
              <Pressable
                onPress={() => void handleManualSync()}
                disabled={syncing}
                style={[
                  styles.syncBtn,
                  { backgroundColor: colors.primary },
                  syncing && { opacity: 0.6 },
                ]}
              >
                <Text
                  style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "800" }}
                >
                  {syncing ? t("syncingNow") : t("syncNow")}
                </Text>
              </Pressable>
            </View>
          </AppCard>
        ) : null}

        {/* 3-Card Summary KPI Strip */}
        <View style={styles.kpiRow}>
          <AppCard style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: colors.success }]}>
              {String(stats.loggedToday).padStart(2, "0")}
            </Text>
            <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>
              {t("loggedToday")}
            </Text>
          </AppCard>

          <AppCard style={styles.kpiCard}>
            <Text style={[styles.kpiVal, { color: colors.warning }]}>
              {String(stats.pendingToday).padStart(2, "0")}
            </Text>
            <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>
              {t("pendingToday")}
            </Text>
          </AppCard>

          <AppCard style={styles.kpiCard}>
            <Text
              style={[
                styles.kpiVal,
                { color: pendingCount > 0 ? colors.danger : colors.primary },
              ]}
            >
              {String(pendingCount).padStart(2, "0")}
            </Text>
            <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>
              {t("pendingSync")}
            </Text>
          </AppCard>
        </View>

        {/* Mode Switcher: RO Units | Visit History */}
        <View style={styles.modeRow}>
          <SelectChip
            label={`${t("unitsList")} (${unitsList.length})`}
            selected={hubTab === "units"}
            onPress={() => setHubTab("units")}
          />
          <SelectChip
            label={`${t("visitHistory")} (${allLogs.length})`}
            selected={hubTab === "history"}
            onPress={() => setHubTab("history")}
          />
        </View>

        {/* Search Input */}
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
            placeholder={t("search")}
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

        {hubTab === "units" ? (
          <>
            {dueNowCount > 0 ? (
              <Pressable
                onPress={() =>
                  setScheduleFilter(
                    scheduleFilter === "due_now" ? "all" : "due_now",
                  )
                }
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  backgroundColor: getCardAccents(isDark).rose.cardBg,
                  borderColor: getCardAccents(isDark).rose.iconBg,
                  borderWidth: 1,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  marginBottom: 10,
                }}
              >
                <Ionicons
                  name="flag"
                  size={16}
                  color={getCardAccents(isDark).rose.iconBg}
                />
                <Text
                  style={{
                    flex: 1,
                    color: getCardAccents(isDark).rose.valueColor,
                    fontSize: 12.5,
                    fontWeight: "800",
                  }}
                >
                  {t("duePlantsAlertStrip").replace(
                    "{count}",
                    String(dueNowCount),
                  )}
                </Text>
              </Pressable>
            ) : dueTomorrowCount > 0 ? (
              <Pressable
                onPress={() =>
                  setScheduleFilter(
                    scheduleFilter === "tomorrow" ? "all" : "tomorrow",
                  )
                }
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                  backgroundColor: getCardAccents(isDark).blue.cardBg,
                  borderColor: getCardAccents(isDark).blue.border,
                  borderWidth: 1,
                  borderRadius: 12,
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  marginBottom: 10,
                }}
              >
                <Ionicons
                  name="calendar-outline"
                  size={16}
                  color={getCardAccents(isDark).blue.iconBg}
                />
                <Text
                  style={{
                    flex: 1,
                    color: getCardAccents(isDark).blue.valueColor,
                    fontSize: 12.5,
                    fontWeight: "800",
                  }}
                >
                  {t("dueTomorrowAlertStrip").replace(
                    "{count}",
                    String(dueTomorrowCount),
                  )}
                </Text>
              </Pressable>
            ) : null}

            <View
              style={{
                flexDirection: "row",
                flexWrap: "wrap",
                gap: 8,
                marginBottom: 12,
              }}
            >
              <SelectChip
                label={`${t("allPlants")} (${plants.length})`}
                selected={scheduleFilter === "all"}
                onPress={() => setScheduleFilter("all")}
              />
              <SelectChip
                label={`${t("filterDueNow")} (${dueNowCount})`}
                selected={scheduleFilter === "due_now"}
                onPress={() => setScheduleFilter("due_now")}
              />
              <SelectChip
                label={`${t("filterDueTomorrow")} (${dueTomorrowCount})`}
                selected={scheduleFilter === "tomorrow"}
                onPress={() => setScheduleFilter("tomorrow")}
              />
            </View>
          </>
        ) : null}

        {/* History Filter Chips */}
        {hubTab === "history" ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            <SelectChip
              label={t("filterAllVisits")}
              selected={historyFilter === "all"}
              onPress={() => setHistoryFilter("all")}
            />
            <SelectChip
              label={t("filterWithReadings")}
              selected={historyFilter === "readings"}
              onPress={() => setHistoryFilter("readings")}
            />
            <SelectChip
              label={t("filterMaintenanceWork")}
              selected={historyFilter === "maintenance"}
              onPress={() => setHistoryFilter("maintenance")}
            />
            <SelectChip
              label={t("filterTdsAlerts")}
              selected={historyFilter === "tds_alert"}
              onPress={() => setHistoryFilter("tds_alert")}
            />
            <SelectChip
              label={t("filterWithExpenses")}
              selected={historyFilter === "expenses"}
              onPress={() => setHistoryFilter("expenses")}
            />
            {isAdmin ? (
              <SelectChip
                label={t("filterPendingReview")}
                selected={historyFilter === "pending_review"}
                onPress={() => setHistoryFilter("pending_review")}
              />
            ) : null}
          </ScrollView>
        ) : null}

        {loading ? (
          <AppCard>
            <ActivityIndicator
              color={colors.primary}
              style={{ marginVertical: 20 }}
            />
          </AppCard>
        ) : hubTab === "units" ? (
          filteredUnits.length === 0 ? (
            <AppCard>
              <Text
                style={{
                  color: colors.textMuted,
                  textAlign: "center",
                  paddingVertical: 16,
                }}
              >
                {t("noUnitsYet")}
              </Text>
            </AppCard>
          ) : (
            filteredUnits.map(({ plant, unit }) => {
              const unitSched = evaluateMaintenanceSchedule(
                plant,
                mergedLatestByUnit[unit.unitId] ?? null,
                unit.unitId,
              );
              const schedVisual = getScheduleAlertVisual(unitSched, t);
              const plantSched = scheduleByPlantId[plant.plantId];
              return (
                <AppCard
                  key={unit.unitId}
                  style={
                    unitSched.hasSchedule
                      ? {
                          ...styles.unitCard,
                          borderLeftWidth: 4,
                          borderLeftColor: schedVisual?.borderColor,
                        }
                      : styles.unitCard
                  }
                >
                  <View style={styles.cardTop}>
                    <IconCircle
                      icon={
                        plant.plantType === "Domestic RO"
                          ? "home-outline"
                          : "water-outline"
                      }
                      variant="soft"
                      size={44}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: colors.text }]}>
                        {plant.plantName}
                      </Text>
                      <Text style={[styles.cardSub, { color: colors.primary }]}>
                        {unit.unitName} ({unit.capacityLph} LPH)
                      </Text>
                      <Text
                        style={[styles.cardSub, { color: colors.textMuted }]}
                      >
                        {plant.clientName} • {plant.locationName} •{" "}
                        {plant.plantType}
                      </Text>
                    </View>
                    <StatusPill
                      label={schedVisual.label}
                      tone={schedVisual.tone}
                    />
                  </View>
                  {unitSched.lastVisit ? (
                    <Text
                      style={{
                        color: colors.textMuted,
                        fontSize: 11.5,
                        marginTop: 6,
                      }}
                    >
                      {t("maintDoneByShort")
                        .replace(
                          "{name}",
                          unitSched.lastVisit.performedByName,
                        )
                        .replace(
                          "{date}",
                          formatShortYmd(unitSched.lastVisit.maintenanceDate),
                        )}
                      {unitSched.lastVisit.isPendingSync
                        ? ` • ${t("maintPendingSyncShort")}`
                        : ""}
                    </Text>
                  ) : null}
                  {unitSched.hasSchedule ? (
                    <Text
                      style={{
                        color: colors.textMuted,
                        fontSize: 11.5,
                        fontWeight: "600",
                        marginTop: 8,
                      }}
                    >
                      {formatScheduleFrequency(
                        plant.maintenanceIntervalDays,
                        t,
                      )}
                      {unitSched.lastVisitDate
                        ? ` • ${t("maintLastVisitShort")}: ${formatShortYmd(unitSched.lastVisitDate)}`
                        : ""}
                      {unitSched.nextDueDate
                        ? ` • ${t("maintNextDueShort")}: ${formatShortYmd(unitSched.nextDueDate)}`
                        : ""}
                      {plantSched?.unitsTotal
                        ? ` • ${
                            (plantSched.unitsDueCount ?? 0) === 0
                              ? t("maintUnitsAllDoneSummary").replace(
                                  "{total}",
                                  String(plantSched.unitsTotal),
                                )
                              : t("maintUnitsPendingSummary")
                                  .replace(
                                    "{pending}",
                                    String(plantSched.unitsDueCount ?? 0),
                                  )
                                  .replace(
                                    "{total}",
                                    String(plantSched.unitsTotal),
                                  )
                          }`
                        : ""}
                    </Text>
                  ) : null}

                  <View style={{ marginTop: 12 }}>
                    <AppButton
                      label={
                        unitSched.isDoneForCycle
                          ? t("maintViewAddExtraBtn")
                          : t("maintLogNowBtn")
                      }
                      variant={
                        unitSched.isDoneForCycle ? "outline" : "primary"
                      }
                      onPress={() => handleOpenLogVisit(plant, unit)}
                    />
                  </View>
                </AppCard>
              );
            })
          )
        ) : filteredLogs.length === 0 ? (
          <AppCard>
            <Text
              style={{
                color: colors.textMuted,
                textAlign: "center",
                paddingVertical: 16,
              }}
            >
              {t("noVisitsYet")}
            </Text>
          </AppCard>
        ) : (
          filteredLogs.map((log) => {
            const pill = getLogStatusPill(log);
            const hasAlert = Boolean(
              log.readings?.isTdsAlert || log.readings?.isPressureAlert,
            );
            return (
              <Pressable
                key={log.maintenanceId}
                onPress={() =>
                  router.push(`/maintenance/${log.maintenanceId}` as never)
                }
              >
                <AppCard style={styles.logCard}>
                  <View style={styles.logHeader}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cardTitle, { color: colors.text }]}>
                        {log.plantName} • {log.unitName}
                      </Text>
                      <Text style={[styles.cardSub, { color: colors.primary }]}>
                        {log.maintenanceCode ? `${log.maintenanceCode} • ` : ""}
                        {log.visitType}
                      </Text>
                    </View>
                    <StatusPill label={pill.label} tone={pill.tone} />
                  </View>

                  {/* Metrics Summary Line */}
                  <View style={styles.summaryBadges}>
                    {log.readings ? (
                      <Text
                        style={[
                          styles.metricBadge,
                          {
                            backgroundColor: log.readings.isTdsAlert
                              ? colors.dangerSoft
                              : colors.primarySoft,
                            color: log.readings.isTdsAlert
                              ? colors.danger
                              : colors.primary,
                          },
                        ]}
                      >
                        TDS: {log.readings.rawWaterTds} →{" "}
                        {log.readings.afterServiceProductTds ??
                          log.readings.productWaterTds}{" "}
                        ppm
                      </Text>
                    ) : null}

                    {log.readings?.calculatedTotalLitres ? (
                      <Text
                        style={[
                          styles.metricBadge,
                          {
                            backgroundColor: colors.surfaceMuted,
                            color: colors.text,
                          },
                        ]}
                      >
                        {log.readings.calculatedTotalLitres} L
                      </Text>
                    ) : null}

                    {log.deviceActions.length > 0 ? (
                      <Text
                        style={[
                          styles.metricBadge,
                          {
                            backgroundColor: colors.surfaceMuted,
                            color: colors.text,
                          },
                        ]}
                      >
                        {log.deviceActions.length} {t("devices")}
                      </Text>
                    ) : null}

                    {log.partsUsed.length > 0 ? (
                      <Text
                        style={[
                          styles.metricBadge,
                          {
                            backgroundColor: colors.surfaceMuted,
                            color: colors.text,
                          },
                        ]}
                      >
                        {log.partsUsed.length} {t("tabStore")}
                      </Text>
                    ) : null}

                    {log.totalAdhocExpenseInr > 0 ? (
                      <Text
                        style={[
                          styles.metricBadge,
                          {
                            backgroundColor: log.expensePaidToWorker
                              ? colors.successSoft
                              : colors.warningSoft,
                            color: log.expensePaidToWorker
                              ? colors.success
                              : colors.warning,
                          },
                        ]}
                      >
                        ₹{log.totalAdhocExpenseInr}
                      </Text>
                    ) : null}

                    {hasAlert ? (
                      <Ionicons
                        name="warning"
                        size={16}
                        color={colors.danger}
                      />
                    ) : null}
                  </View>

                  <Text
                    style={{
                      color: colors.textMuted,
                      fontSize: 11,
                      marginTop: 8,
                    }}
                  >
                    {t("doneBy")}: {log.performedByName} •{" "}
                    {formatVisitDate(log)}
                  </Text>
                </AppCard>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 10,
  },
  title: { fontSize: 22, fontWeight: "800" },
  sub: { fontSize: 12, marginTop: 2 },
  syncRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  syncBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  kpiRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  kpiCard: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginBottom: 0,
    alignItems: "center",
  },
  kpiVal: { fontSize: 22, fontWeight: "800" },
  kpiLbl: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
    textAlign: "center",
  },
  modeRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 14 },
  chipsRow: { gap: 8, paddingBottom: 12 },
  unitCard: { padding: 14, marginBottom: 10 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardTitle: { fontSize: 15, fontWeight: "800" },
  cardSub: { fontSize: 12, marginTop: 2, fontWeight: "600" },
  logCard: { padding: 14, marginBottom: 10 },
  logHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  summaryBadges: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },
  metricBadge: {
    fontSize: 11,
    fontWeight: "700",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    overflow: "hidden",
  },
});
