import {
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
    getAllClients,
    getAllPlants,
    getCachedWorkerAssets,
    getUnitsByPlant,
} from "@/services/assetService";
import { getSharedLatestVisitsByUnit } from "@/services/maintenanceService";
import { Client, Plant, PlantUnit } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import {
    buildLatestVisitsByUnit,
    compareByScheduleUrgency,
    formatScheduleFrequency,
    formatShortYmd,
    getScheduleAlertVisual,
    LatestVisitRecord,
    MaintenanceScheduleInfo,
    summarizePlantUnitsSchedule,
} from "@/utils/maintenanceSchedule";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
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

type HubMode = "plants" | "clients";

export default function PlantsHubScreen() {
  const { session, isOnline } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const { pendingQueue } = useSync();
  const { filter: routeFilter } = useLocalSearchParams<{ filter?: string }>();

  const isAdmin = session?.role === "admin";
  const [mode, setMode] = useState<HubMode>("plants");
  const [plants, setPlants] = useState<Plant[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [units, setUnits] = useState<PlantUnit[]>([]);
  const [sharedLatestByUnit, setSharedLatestByUnit] = useState<
    Record<string, LatestVisitRecord>
  >({});
  const [search, setSearch] = useState("");
  const [onlyDue, setOnlyDue] = useState(routeFilter === "due");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!session) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        if (isAdmin) {
          const [plantList, clientList, shared] = await Promise.all([
            getAllPlants(),
            getAllClients(),
            getSharedLatestVisitsByUnit(undefined, isOnline),
          ]);
          setPlants(plantList);
          setClients(clientList);
          setSharedLatestByUnit(shared.latestByUnit);
          const unitGroups = await Promise.all(
            plantList.map((plant) => getUnitsByPlant(plant.plantId)),
          );
          setUnits(unitGroups.flat());
        } else {
          if (isOnline) {
            const cached = await fetchAndCacheWorkerAssets(session.userId);
            setPlants(cached.plants);
            setUnits(
              Object.values(cached.unitsByPlantId).flat(),
            );
            const shared = await getSharedLatestVisitsByUnit(
              cached.plants.map((p) => p.plantId),
              true,
            );
            setSharedLatestByUnit(shared.latestByUnit);
          } else {
            const cached = await getCachedWorkerAssets();
            setPlants(cached?.plants ?? []);
            setUnits(
              cached
                ? Object.values(cached.unitsByPlantId).flat()
                : [],
            );
            const shared = await getSharedLatestVisitsByUnit(
              (cached?.plants ?? []).map((p) => p.plantId),
              false,
            );
            setSharedLatestByUnit(shared.latestByUnit);
          }
        }
      } catch {
        if (!isAdmin) {
          const cached = await getCachedWorkerAssets();
          setPlants(cached?.plants ?? []);
        } else {
          showNotice(t("roPlants"), t("errNetworkLogin"), "error");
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

  const mergedLatestByUnit = useMemo(
    () => buildLatestVisitsByUnit([], pendingQueue, sharedLatestByUnit),
    [pendingQueue, sharedLatestByUnit],
  );

  const scheduleByPlantId = useMemo(() => {
    const map: Record<string, MaintenanceScheduleInfo> = {};
    plants.forEach((plant) => {
      map[plant.plantId] = summarizePlantUnitsSchedule(
        plant,
        units.filter((u) => u.plantId === plant.plantId),
        mergedLatestByUnit,
      );
    });
    return map;
  }, [plants, units, mergedLatestByUnit]);

  const duePlantCount = useMemo(
    () => plants.filter((p) => scheduleByPlantId[p.plantId]?.isUrgent).length,
    [plants, scheduleByPlantId],
  );

  const filteredPlants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plants
      .filter((p) => {
        if (onlyDue && !scheduleByPlantId[p.plantId]?.isUrgent) return false;
        if (!q) return true;
        return (
          p.plantName.toLowerCase().includes(q) ||
          p.plantCode.toLowerCase().includes(q) ||
          p.clientName.toLowerCase().includes(q) ||
          p.locationName.toLowerCase().includes(q) ||
          p.plantType.toLowerCase().includes(q)
        );
      })
      .slice()
      .sort((a, b) => {
        const infoA = scheduleByPlantId[a.plantId];
        const infoB = scheduleByPlantId[b.plantId];
        if (infoA && infoB) {
          const diff = compareByScheduleUrgency(infoA, infoB);
          if (diff !== 0) return diff;
        }
        return a.plantName.localeCompare(b.plantName);
      });
  }, [plants, search, onlyDue, scheduleByPlantId]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.clientName.toLowerCase().includes(q) ||
        c.clientCode.toLowerCase().includes(q) ||
        c.contactPerson.toLowerCase().includes(q) ||
        c.contactNumber.includes(q),
    );
  }, [clients, search]);

  const statusTone = (status: string) =>
    status === "active"
      ? "success"
      : status === "under_maintenance"
        ? "warning"
        : "danger";

  const statusLabel = (status: string) =>
    status === "active"
      ? t("active")
      : status === "under_maintenance"
        ? t("underMaintenance")
        : t("inactive");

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
              {isAdmin
                ? mode === "plants"
                  ? t("roPlants")
                  : t("clients")
                : t("tabMyPlants")}
            </Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              {isAdmin
                ? `${plants.length} ${t("roPlants")} • ${clients.length} ${t("clients")}`
                : isOnline
                  ? t("online")
                  : t("offline")}
            </Text>
          </View>

          {isAdmin ? (
            <IconCircle
              icon="add"
              variant="solid"
              size={44}
              onPress={() =>
                router.push(
                  (mode === "plants"
                    ? "/plants/plant-form"
                    : "/plants/client-form") as never,
                )
              }
            />
          ) : null}
        </View>

        {/* Admin Mode Switcher: RO Plants | Clients */}
        {isAdmin ? (
          <View style={styles.modeRow}>
            <SelectChip
              label={`${t("roPlants")} (${plants.length})`}
              selected={mode === "plants"}
              onPress={() => setMode("plants")}
            />
            <SelectChip
              label={`${t("clients")} (${clients.length})`}
              selected={mode === "clients"}
              onPress={() => setMode("clients")}
            />
          </View>
        ) : null}

        {/* Search Box */}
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

        {(mode === "plants" || !isAdmin) && duePlantCount > 0 ? (
          <View style={styles.modeRow}>
            <SelectChip
              label={`${t("allPlants")} (${plants.length})`}
              selected={!onlyDue}
              onPress={() => setOnlyDue(false)}
            />
            <SelectChip
              label={`${t("filterDueNow")} (${duePlantCount})`}
              selected={onlyDue}
              onPress={() => setOnlyDue(true)}
            />
          </View>
        ) : null}

        {loading ? (
          <AppCard>
            <ActivityIndicator
              color={colors.primary}
              style={{ marginVertical: 20 }}
            />
          </AppCard>
        ) : mode === "plants" || !isAdmin ? (
          filteredPlants.length === 0 ? (
            <AppCard>
              <Text
                style={{
                  color: colors.textMuted,
                  textAlign: "center",
                  paddingVertical: 16,
                }}
              >
                {t("noPlantsYet")}
              </Text>
            </AppCard>
          ) : (
            filteredPlants.map((plant) => (
              <Pressable
                key={plant.plantId}
                onPress={() => router.push(`/plants/${plant.plantId}` as never)}
              >
                <AppCard style={styles.itemCard}>
                  <View style={styles.itemTop}>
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
                      <Text style={[styles.itemTitle, { color: colors.text }]}>
                        {plant.plantName}
                      </Text>
                      <Text
                        style={[styles.itemSub, { color: colors.textMuted }]}
                      >
                        {plant.plantCode} • {plant.clientName} •{" "}
                        {plant.locationName}
                      </Text>
                      <View style={styles.metaRow}>
                        <Text
                          style={[styles.tagText, { color: colors.primary }]}
                        >
                          {plant.plantType}
                        </Text>
                        <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                          • {plant.capacityLph} LPH
                        </Text>
                        {isAdmin ? (
                          <Text
                            style={{ color: colors.textMuted, fontSize: 12 }}
                          >
                            • {plant.assignedWorkerIds?.length ?? 0}{" "}
                            {t("roleWorker")}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                    <StatusPill
                      label={statusLabel(plant.status)}
                      tone={statusTone(plant.status)}
                    />
                  </View>
                  {(() => {
                    const sched = scheduleByPlantId[plant.plantId];
                    if (!sched || (!sched.hasSchedule && sched.status !== "done_today"))
                      return null;
                    const visual = getScheduleAlertVisual(sched, t);
                    return (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "space-between",
                          marginTop: 10,
                          paddingTop: 8,
                          borderTopWidth: 1,
                          borderTopColor: colors.divider,
                          gap: 8,
                        }}
                      >
                        <Text
                          style={{
                            color: colors.textMuted,
                            fontSize: 11.5,
                            fontWeight: "600",
                            flex: 1,
                          }}
                        >
                          {formatScheduleFrequency(
                            plant.maintenanceIntervalDays,
                            t,
                          )}
                          {sched.nextDueDate
                            ? ` • ${t("maintNextDueShort")}: ${formatShortYmd(sched.nextDueDate)}`
                            : ""}
                        </Text>
                        <StatusPill
                          label={visual.label}
                          tone={visual.tone}
                        />
                      </View>
                    );
                  })()}
                </AppCard>
              </Pressable>
            ))
          )
        ) : filteredClients.length === 0 ? (
          <AppCard>
            <Text
              style={{
                color: colors.textMuted,
                textAlign: "center",
                paddingVertical: 16,
              }}
            >
              {t("noClientsYet")}
            </Text>
          </AppCard>
        ) : (
          filteredClients.map((client) => (
            <AppCard key={client.clientId} style={styles.itemCard}>
              <View style={styles.itemTop}>
                <IconCircle icon="business-outline" variant="soft" size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemTitle, { color: colors.text }]}>
                    {client.clientName}
                  </Text>
                  <Text style={[styles.itemSub, { color: colors.textMuted }]}>
                    {client.clientCode} • {client.clientType}
                  </Text>
                  <Text style={[styles.itemSub, { color: colors.textMuted }]}>
                    {client.contactPerson} • {client.contactNumber}
                  </Text>
                </View>
                <StatusPill
                  label={
                    client.status === "active" ? t("active") : t("inactive")
                  }
                  tone={client.status === "active" ? "success" : "danger"}
                />
              </View>

              <View
                style={[styles.actionBar, { borderTopColor: colors.divider }]}
              >
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/plants/client-form",
                      params: { clientId: client.clientId },
                    } as never)
                  }
                  style={styles.smallBtn}
                >
                  <Ionicons
                    name="create-outline"
                    size={16}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.smallBtnText, { color: colors.primary }]}
                  >
                    {t("editClient")}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/plants/location-form",
                      params: {
                        clientId: client.clientId,
                        clientName: client.clientName,
                      },
                    } as never)
                  }
                  style={styles.smallBtn}
                >
                  <Ionicons
                    name="location-outline"
                    size={16}
                    color={colors.accent}
                  />
                  <Text style={[styles.smallBtnText, { color: colors.accent }]}>
                    + {t("addLocation")}
                  </Text>
                </Pressable>
              </View>
            </AppCard>
          ))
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
  modeRow: { flexDirection: "row", gap: 8, marginBottom: 12 },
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
  itemCard: { padding: 14, marginBottom: 10 },
  itemTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  itemTitle: { fontSize: 15, fontWeight: "800" },
  itemSub: { fontSize: 12, marginTop: 2 },
  metaRow: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 5 },
  tagText: { fontSize: 12, fontWeight: "700" },
  actionBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 10,
  },
  smallBtn: { flexDirection: "row", alignItems: "center", gap: 5 },
  smallBtnText: { fontSize: 12, fontWeight: "700" },
});
