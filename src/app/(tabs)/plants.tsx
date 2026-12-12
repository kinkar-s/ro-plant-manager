import {
    AppCard,
    IconCircle,
    SelectChip,
    StatusPill,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    fetchAndCacheWorkerAssets,
    getAllClients,
    getAllPlants,
    getCachedWorkerAssets,
} from "@/services/assetService";
import { Client, Plant } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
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

  const isAdmin = session?.role === "admin";
  const [mode, setMode] = useState<HubMode>("plants");
  const [plants, setPlants] = useState<Plant[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!session) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        if (isAdmin) {
          const [plantList, clientList] = await Promise.all([
            getAllPlants(),
            getAllClients(),
          ]);
          setPlants(plantList);
          setClients(clientList);
        } else {
          if (isOnline) {
            const cached = await fetchAndCacheWorkerAssets(session.userId);
            setPlants(cached.plants);
          } else {
            const cached = await getCachedWorkerAssets();
            setPlants(cached?.plants ?? []);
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

  const filteredPlants = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return plants;
    return plants.filter(
      (p) =>
        p.plantName.toLowerCase().includes(q) ||
        p.plantCode.toLowerCase().includes(q) ||
        p.clientName.toLowerCase().includes(q) ||
        p.locationName.toLowerCase().includes(q) ||
        p.plantType.toLowerCase().includes(q),
    );
  }, [plants, search]);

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
