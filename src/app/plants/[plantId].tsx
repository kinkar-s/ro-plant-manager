import {
    AppButton,
    AppCard,
    AppScreen,
    HeroBanner,
    InfoField,
    SelectChip,
    StatusPill,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { useSync } from "@/context/SyncContext";
import {
    getCachedWorkerAssets,
    getClientById,
    getPlantById,
    getUnitsByPlant,
    syncPlantWorkerAssignments,
} from "@/services/assetService";
import { getSharedLatestVisitsByUnit } from "@/services/maintenanceService";
import { getAllUsers } from "@/services/userService";
import { Client, Plant, PlantUnit, User } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import {
    buildLatestVisitsByUnit,
    evaluateMaintenanceSchedule,
    formatScheduleFrequency,
    formatShortYmd,
    getScheduleAlertVisual,
    LatestVisitRecord,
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
    Linking,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

type DetailTab = "overview" | "units" | "workers";

export default function PlantDetailScreen() {
  const { plantId } = useLocalSearchParams<{ plantId: string }>();
  const { session, isOnline } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const { pendingQueue } = useSync();

  const isAdmin = session?.role === "admin";
  const [tab, setTab] = useState<DetailTab>("units");
  const [loading, setLoading] = useState(true);
  const [savingWorkers, setSavingWorkers] = useState(false);

  const [plant, setPlant] = useState<Plant | null>(null);
  const [units, setUnits] = useState<PlantUnit[]>([]);
  const [workers, setWorkers] = useState<User[]>([]);
  const [selectedWorkerIds, setSelectedWorkerIds] = useState<string[]>([]);
  const [expandedUnitId, setExpandedUnitId] = useState<string | null>(null);
  const [clientInfo, setClientInfo] = useState<Client | null>(null);
  const [sharedLatestByUnit, setSharedLatestByUnit] = useState<
    Record<string, LatestVisitRecord>
  >({});

  useFocusEffect(
    useCallback(() => {
      if (!plantId) return;
      const load = async () => {
        setLoading(true);
        try {
          if (!isAdmin && !isOnline) {
            const cached = await getCachedWorkerAssets();
            const cachedPlant =
              cached?.plants.find((p) => p.plantId === plantId) ?? null;
            setPlant(cachedPlant);
            setUnits(cached?.unitsByPlantId[plantId] ?? []);
            if (cachedPlant?.clientId) {
              setClientInfo(await getClientById(cachedPlant.clientId, false));
            } else {
              setClientInfo(null);
            }
            if (cachedPlant) {
              const visitRes = await getSharedLatestVisitsByUnit(
                [cachedPlant.plantId],
                false,
              );
              setSharedLatestByUnit(visitRes.latestByUnit);
            }
            return;
          }

          const [p, unitList, userList] = await Promise.all([
            getPlantById(plantId),
            getUnitsByPlant(plantId),
            isAdmin ? getAllUsers() : Promise.resolve([]),
          ]);
          setPlant(p);
          setUnits(unitList);
          if (p?.clientId) {
            const [foundClient, visitRes] = await Promise.all([
              getClientById(p.clientId, isOnline),
              getSharedLatestVisitsByUnit([p.plantId], isOnline),
            ]);
            setClientInfo(foundClient);
            setSharedLatestByUnit(visitRes.latestByUnit);
          } else {
            setClientInfo(null);
            setSharedLatestByUnit({});
          }
          setExpandedUnitId((current) =>
            unitList.length > 0 && !current ? unitList[0].unitId : current,
          );
          if (isAdmin) {
            setWorkers(
              userList.filter(
                (u) => u.role === "worker" && u.status === "active",
              ),
            );
            setSelectedWorkerIds(p?.assignedWorkerIds ?? []);
          }
        } catch {
          showNotice(t("roPlants"), t("errNetworkLogin"), "error");
        } finally {
          setLoading(false);
        }
      };
      void load();
    }, [plantId, isAdmin, isOnline, t]),
  );

  const mergedLatestByUnit = useMemo(
    () => buildLatestVisitsByUnit([], pendingQueue, sharedLatestByUnit),
    [pendingQueue, sharedLatestByUnit],
  );
  const plantSched =
    plant
      ? summarizePlantUnitsSchedule(plant, units, mergedLatestByUnit)
      : null;

  if (!session) return <Redirect href="/login" />;

  const toggleWorker = (workerId: string) => {
    setSelectedWorkerIds((prev) =>
      prev.includes(workerId)
        ? prev.filter((id) => id !== workerId)
        : [...prev, workerId],
    );
  };

  const handleSaveWorkers = async () => {
    if (!plant || !session) return;
    setSavingWorkers(true);
    try {
      await syncPlantWorkerAssignments(
        plant,
        selectedWorkerIds,
        workers,
        session,
      );
      setPlant({ ...plant, assignedWorkerIds: selectedWorkerIds });
      showNotice(t("assignWorkers"), t("savedSuccessfully"), "success");
    } catch {
      showNotice(t("assignWorkers"), t("errNetworkLogin"), "error");
    } finally {
      setSavingWorkers(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.replace("/plants" as never);
  };

  const clientDigits = (clientInfo?.contactNumber ?? "").replace(/\D/g, "");
  const handleCallClient = () => {
    if (!clientDigits) return;
    void Linking.openURL(`tel:${clientDigits}`).catch(() => {});
  };
  const handleWhatsAppClient = () => {
    if (!clientDigits) return;
    const waPhone =
      clientDigits.length === 10 ? `91${clientDigits}` : clientDigits;
    void Linking.openURL(`https://wa.me/${waPhone}`).catch(() => {});
  };

  return (
    <AppScreen>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {plant?.plantName ?? t("roPlants")}
        </Text>
        {isAdmin && plant ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/plants/plant-form",
                params: { plantId: plant.plantId },
              } as never)
            }
          >
            <Ionicons name="create-outline" size={22} color={colors.primary} />
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <AppCard>
          <ActivityIndicator
            color={colors.primary}
            style={{ marginVertical: 20 }}
          />
        </AppCard>
      ) : !plant ? (
        <AppCard>
          <Text style={{ color: colors.textMuted }}>{t("noPlantsYet")}</Text>
        </AppCard>
      ) : (
        <>
          <HeroBanner
            eyebrow={`${plant.plantCode} • ${plant.plantType.toUpperCase()}`}
            title={plant.plantName}
            subtitle={`${plant.clientName} • ${plant.locationName} • ${plant.capacityLph} LPH${
              clientInfo?.contactNumber
                ? ` • ${clientInfo.contactNumber}`
                : ""
            }`}
          />

          {clientInfo?.contactNumber ? (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 10,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: 14,
                paddingHorizontal: 14,
                paddingVertical: 10,
                marginTop: -6,
                marginBottom: 14,
              }}
            >
              <Ionicons
                name="person-circle-outline"
                size={22}
                color={colors.primary}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: 11,
                    fontWeight: "700",
                  }}
                >
                  {t("clientContactLabel")}
                  {clientInfo.contactPerson
                    ? ` • ${clientInfo.contactPerson}`
                    : ""}
                </Text>
                <Text
                  style={{
                    color: colors.text,
                    fontSize: 15,
                    fontWeight: "800",
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {clientInfo.contactNumber}
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={handleCallClient}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 5,
                  backgroundColor: colors.primary,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 10,
                }}
              >
                <Ionicons name="call" size={14} color="#FFFFFF" />
                <Text
                  style={{ color: "#FFFFFF", fontSize: 12.5, fontWeight: "800" }}
                >
                  {t("callClientBtn")}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={handleWhatsAppClient}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: colors.successSoft,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons
                  name="logo-whatsapp"
                  size={18}
                  color={colors.success}
                />
              </Pressable>
            </View>
          ) : null}

          {/* Section Tabs */}
          <View style={styles.tabRow}>
            <SelectChip
              label={`${t("roUnits")} (${units.length})`}
              selected={tab === "units"}
              onPress={() => setTab("units")}
            />
            <SelectChip
              label={t("overview")}
              selected={tab === "overview"}
              onPress={() => setTab("overview")}
            />
            {isAdmin ? (
              <SelectChip
                label={`${t("assignedWorkers")} (${selectedWorkerIds.length})`}
                selected={tab === "workers"}
                onPress={() => setTab("workers")}
              />
            ) : null}
          </View>

          {/* TAB 1: RO UNITS & EMBEDDED DEVICES[] */}
          {tab === "units" ? (
            <>
              {isAdmin ? (
                <View style={{ marginBottom: 12 }}>
                  <AppButton
                    label={`+ ${t("addUnit")}`}
                    onPress={() =>
                      router.push({
                        pathname: "/plants/unit-form",
                        params: {
                          plantId: plant.plantId,
                          plantName: plant.plantName,
                          plantType: plant.plantType,
                          clientId: plant.clientId,
                          locationId: plant.locationId,
                        },
                      } as never)
                    }
                  />
                </View>
              ) : null}

              {units.length === 0 ? (
                <AppCard>
                  <Text
                    style={{
                      color: colors.textMuted,
                      textAlign: "center",
                      paddingVertical: 14,
                    }}
                  >
                    {t("noUnitsYet")}
                  </Text>
                </AppCard>
              ) : (
                units.map((unit) => {
                  const isOpen = expandedUnitId === unit.unitId;
                  const activeDevices = unit.devices.filter(
                    (d) => d.status !== "inactive",
                  );
                  const unitSched = evaluateMaintenanceSchedule(
                    plant,
                    mergedLatestByUnit[unit.unitId] ?? null,
                    unit.unitId,
                  );
                  const unitVisual = getScheduleAlertVisual(unitSched, t);
                  return (
                    <AppCard key={unit.unitId} style={styles.unitCard}>
                      <Pressable
                        onPress={() =>
                          setExpandedUnitId(isOpen ? null : unit.unitId)
                        }
                        style={styles.unitHeader}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={[styles.unitTitle, { color: colors.text }]}
                          >
                            {unit.unitName}
                          </Text>
                          <Text
                            style={{
                              color: colors.textMuted,
                              fontSize: 12,
                              marginTop: 2,
                            }}
                          >
                            {unit.unitCode} • {unit.capacityLph} LPH •{" "}
                            {activeDevices.length} {t("devices")}
                          </Text>
                          {unit.powerConfiguration ? (
                            <Text
                              style={{
                                color: colors.primary,
                                fontSize: 11,
                                fontWeight: "700",
                                marginTop: 3,
                              }}
                            >
                              {unit.powerConfiguration}
                            </Text>
                          ) : null}
                          {unitSched.lastVisit ? (
                            <Text
                              style={{
                                color: colors.textMuted,
                                fontSize: 11,
                                marginTop: 3,
                              }}
                            >
                              {t("maintDoneByShort")
                                .replace(
                                  "{name}",
                                  unitSched.lastVisit.performedByName,
                                )
                                .replace(
                                  "{date}",
                                  formatShortYmd(
                                    unitSched.lastVisit.maintenanceDate,
                                  ),
                                )}
                              {unitSched.lastVisit.isPendingSync
                                ? ` • ${t("maintPendingSyncShort")}`
                                : ""}
                            </Text>
                          ) : null}
                        </View>

                        <View style={{ alignItems: "flex-end", gap: 6 }}>
                          <StatusPill
                            label={
                              unit.status === "active"
                                ? t("active")
                                : t("inactive")
                            }
                            tone={
                              unit.status === "active" ? "success" : "warning"
                            }
                          />
                          {unit.status !== "inactive" ? (
                            <StatusPill
                              label={unitVisual.label}
                              tone={unitVisual.tone}
                            />
                          ) : null}
                          <Ionicons
                            name={isOpen ? "chevron-up" : "chevron-down"}
                            size={18}
                            color={colors.textMuted}
                          />
                        </View>
                      </Pressable>

                      {isOpen ? (
                        <View
                          style={[
                            styles.deviceList,
                            { borderTopColor: colors.divider },
                          ]}
                        >
                          {unit.devices
                            .slice()
                            .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
                            .map((dev) => (
                              <View
                                key={dev.deviceId}
                                style={[
                                  styles.deviceRow,
                                  { borderBottomColor: colors.divider },
                                ]}
                              >
                                <View style={{ flex: 1 }}>
                                  <Text
                                    style={[
                                      styles.devTitle,
                                      { color: colors.text },
                                    ]}
                                  >
                                    {dev.sequenceOrder}. {dev.deviceLabel}
                                  </Text>
                                  <Text
                                    style={{
                                      color: colors.textMuted,
                                      fontSize: 11,
                                      marginTop: 2,
                                    }}
                                  >
                                    {dev.deviceId}
                                    {dev.subType ? ` • ${dev.subType}` : ""}
                                    {dev.brandAndModel
                                      ? ` • ${dev.brandAndModel}`
                                      : ""}
                                  </Text>
                                </View>
                                <StatusPill
                                  label={dev.status}
                                  tone={
                                    dev.status === "active"
                                      ? "success"
                                      : dev.status === "faulty"
                                        ? "danger"
                                        : "neutral"
                                  }
                                />
                              </View>
                            ))}

                          {isAdmin ? (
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
                                onPress={() =>
                                  router.push({
                                    pathname: "/maintenance/log-visit",
                                    params: {
                                      plantId: plant.plantId,
                                      unitId: unit.unitId,
                                    },
                                  } as never)
                                }
                              />
                              <AppButton
                                label={t("editUnit")}
                                variant="outline"
                                onPress={() =>
                                  router.push({
                                    pathname: "/plants/unit-form",
                                    params: {
                                      unitId: unit.unitId,
                                      plantId: plant.plantId,
                                      plantName: plant.plantName,
                                      plantType: plant.plantType,
                                      clientId: plant.clientId,
                                      locationId: plant.locationId,
                                    },
                                  } as never)
                                }
                              />
                            </View>
                          ) : null}
                        </View>
                      ) : null}
                    </AppCard>
                  );
                })
              )}
            </>
          ) : null}

          {/* TAB 2: OVERVIEW */}
          {tab === "overview" ? (
            <AppCard>
              <InfoField label={t("clients")} value={plant.clientName} />
              <InfoField label={t("locations")} value={plant.locationName} />
              <InfoField
                label={t("plantType")}
                value={`${plant.plantType} (${plant.capacityLph} LPH)`}
              />
              {(() => {
                const sched = plantSched;
                const visual = sched
                  ? getScheduleAlertVisual(sched, t)
                  : null;
                if (!sched || !visual) {
                  return (
                    <InfoField
                      label={t("maintenanceScheduleLabel")}
                      value={formatScheduleFrequency(
                        plant.maintenanceIntervalDays,
                        t,
                      )}
                    />
                  );
                }
                return (
                  <>
                    <InfoField
                      label={t("maintenanceScheduleLabel")}
                      value={formatScheduleFrequency(
                        plant.maintenanceIntervalDays,
                        t,
                      )}
                    />
                    {sched.hasSchedule ? (
                      <>
                        <InfoField
                          label={t("maintLastVisitShort")}
                          value={
                            sched.lastVisitDate
                              ? formatShortYmd(sched.lastVisitDate)
                              : "—"
                          }
                        />
                        <InfoField
                          label={`${t("maintNextDueShort")} (${visual.label})`}
                          value={
                            sched.nextDueDate
                              ? formatShortYmd(sched.nextDueDate)
                              : "—"
                          }
                          accentValue={sched.isUrgent}
                        />
                      </>
                    ) : null}
                  </>
                );
              })()}
              <InfoField
                label={t("maxProductTds")}
                value={`${plant.thresholds?.maxProductTds ?? 100} ppm`}
              />

              {plant.plantType !== "Domestic RO" ? (
                <InfoField
                  label={`${t("minPressure")} / ${t("maxPressure")}`}
                  value={`${plant.thresholds?.minOperatingPressure ?? 6} – ${
                    plant.thresholds?.maxOperatingPressure ?? 14
                  } kg/cm²`}
                />
              ) : null}
            </AppCard>
          ) : null}

          {/* TAB 3: ASSIGNED WORKERS (ADMIN ATOMIC BATCH SYNC) */}
          {tab === "workers" && isAdmin ? (
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("assignWorkers")}
              </Text>
              {workers.length === 0 ? (
                <Text style={{ color: colors.textMuted, marginBottom: 12 }}>
                  {t("noUsersFound")}
                </Text>
              ) : (
                workers.map((w) => {
                  const checked = selectedWorkerIds.includes(w.userId);
                  return (
                    <Pressable
                      key={w.userId}
                      onPress={() => toggleWorker(w.userId)}
                      style={[
                        styles.workerRow,
                        { borderBottomColor: colors.divider },
                      ]}
                    >
                      <Ionicons
                        name={checked ? "checkbox" : "square-outline"}
                        size={22}
                        color={checked ? colors.primary : colors.textMuted}
                      />
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{
                            color: colors.text,
                            fontWeight: "700",
                            fontSize: 14,
                          }}
                        >
                          {w.fullName}
                        </Text>
                        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                          {w.employeeCode ? `${w.employeeCode} • ` : ""}
                          {w.mobileNumber}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })
              )}

              <View style={{ marginTop: 16 }}>
                <AppButton
                  label={t("saveAssignments")}
                  onPress={handleSaveWorkers}
                  loading={savingWorkers}
                />
              </View>
            </AppCard>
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
  tabRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 14 },
  unitCard: { padding: 14 },
  unitHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  unitTitle: { fontSize: 15, fontWeight: "800" },
  deviceList: { borderTopWidth: 1, marginTop: 12, paddingTop: 8 },
  deviceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  devTitle: { fontSize: 13, fontWeight: "700" },
  sectionTitle: { fontSize: 15, fontWeight: "800", marginBottom: 10 },
  workerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
});
