import {
    AppButton,
    AppCard,
    AppInput,
    AppScreen,
    SelectChip,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    createPlant,
    getAllClients,
    getAllLocations,
    getPlantById,
    updatePlant,
} from "@/services/assetService";
import { AssetStatus, Client, Location, PlantType } from "@/types/models";
import { showNotice } from "@/utils/alerts";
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
    StyleSheet,
    Text,
    View,
} from "react-native";

const PLANT_TYPES: PlantType[] = [
  "Commercial RO",
  "Domestic RO",
  "Industrial RO",
  "Institutional RO",
  "Water ATM / Cooler",
  "Softener / DM Plant",
  "Other",
];

export default function PlantFormScreen() {
  const { plantId } = useLocalSearchParams<{ plantId?: string }>();
  const isEdit = Boolean(plantId);

  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [clients, setClients] = useState<Client[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);

  const [clientId, setClientId] = useState("");
  const [clientName, setClientName] = useState("");
  const [locationId, setLocationId] = useState("");
  const [locationName, setLocationName] = useState("");
  const [plantName, setPlantName] = useState("");
  const [plantType, setPlantType] = useState<PlantType>("Commercial RO");
  const [capacityLph, setCapacityLph] = useState("500");
  const [maxProductTds, setMaxProductTds] = useState("100");
  const [minPressure, setMinPressure] = useState("6");
  const [maxPressure, setMaxPressure] = useState("14");
  const [maintenanceIntervalDays, setMaintenanceIntervalDays] = useState("");
  const [status, setStatus] = useState<AssetStatus>("active");

  useFocusEffect(
    useCallback(() => {
      const load = async () => {
        setLoading(true);
        try {
          const [clientList, locList, existing] = await Promise.all([
            getAllClients(),
            getAllLocations(),
            isEdit && plantId ? getPlantById(plantId) : Promise.resolve(null),
          ]);
          setClients(clientList.filter((c) => c.status === "active"));
          setLocations(locList.filter((l) => l.status === "active"));

          if (existing) {
            setClientId(existing.clientId);
            setClientName(existing.clientName);
            setLocationId(existing.locationId);
            setLocationName(existing.locationName);
            setPlantName(existing.plantName);
            setPlantType(existing.plantType);
            setCapacityLph(String(existing.capacityLph || ""));
            setMaxProductTds(String(existing.thresholds?.maxProductTds ?? 100));
            setMinPressure(
              String(existing.thresholds?.minOperatingPressure ?? 6),
            );
            setMaxPressure(
              String(existing.thresholds?.maxOperatingPressure ?? 14),
            );
            setMaintenanceIntervalDays(
              existing.maintenanceIntervalDays &&
                existing.maintenanceIntervalDays > 0
                ? String(existing.maintenanceIntervalDays)
                : "",
            );
            setStatus(existing.status);
          }
        } finally {
          setLoading(false);
        }
      };
      void load();
    }, [isEdit, plantId]),
  );

  const clientLocations = useMemo(
    () => locations.filter((l) => l.clientId === clientId),
    [locations, clientId],
  );

  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") return <Redirect href="/(tabs)/home" />;

  const isDomestic = plantType === "Domestic RO";

  const handleSave = async () => {
    if (!clientId) {
      showNotice(t("roPlants"), t("errSelectClient"), "warning");
      return;
    }
    if (!locationId) {
      showNotice(t("roPlants"), t("errSelectLocation"), "warning");
      return;
    }
    if (!plantName.trim()) {
      showNotice(t("roPlants"), t("errRequiredField"), "warning");
      return;
    }

    setSaving(true);
    try {
      const parsedInterval = Number(maintenanceIntervalDays);
      const payload = {
        clientId,
        clientName,
        locationId,
        locationName,
        plantName,
        plantType,
        capacityLph: Number(capacityLph) || 0,
        thresholds: {
          maxProductTds: Number(maxProductTds) || 100,
          ...(isDomestic
            ? {}
            : {
                minOperatingPressure: Number(minPressure) || 6,
                maxOperatingPressure: Number(maxPressure) || 14,
              }),
        },
        maintenanceIntervalDays:
          Number.isFinite(parsedInterval) && parsedInterval > 0
            ? Math.floor(parsedInterval)
            : null,
        status,
      };

      if (isEdit && plantId) {
        await updatePlant(plantId, payload, session);
        showNotice(t("roPlants"), t("savedSuccessfully"), "success");
        router.back();
      } else {
        const created = await createPlant(payload, session);
        showNotice(t("roPlants"), t("savedSuccessfully"), "success");
        router.replace(`/plants/${created.plantId}` as never);
      }
    } catch {
      showNotice(t("roPlants"), t("errNetworkLogin"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppScreen>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>
          {isEdit ? t("editPlant") : t("addPlant")}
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
        <AppCard>
          {/* Step 1: Select Client */}
          <View style={styles.rowBetween}>
            <Text style={[styles.label, { color: colors.text }]}>
              {t("selectClient")}
            </Text>
            <Pressable
              onPress={() => router.push("/plants/client-form" as never)}
            >
              <Text
                style={{
                  color: colors.primary,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                + {t("addClient")}
              </Text>
            </Pressable>
          </View>
          {clients.length === 0 ? (
            <Text
              style={{
                color: colors.textMuted,
                fontSize: 12,
                marginBottom: 14,
              }}
            >
              {t("noClientsYet")}
            </Text>
          ) : (
            <View style={styles.chipsRow}>
              {clients.map((c) => (
                <SelectChip
                  key={c.clientId}
                  label={c.clientName}
                  selected={clientId === c.clientId}
                  onPress={() => {
                    setClientId(c.clientId);
                    setClientName(c.clientName);
                    setLocationId("");
                    setLocationName("");
                  }}
                />
              ))}
            </View>
          )}

          {/* Step 2: Cascading Location Picker */}
          {clientId ? (
            <>
              <View style={styles.rowBetween}>
                <Text style={[styles.label, { color: colors.text }]}>
                  {t("selectLocation")}
                </Text>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/plants/location-form",
                      params: { clientId, clientName },
                    } as never)
                  }
                >
                  <Text
                    style={{
                      color: colors.primary,
                      fontSize: 12,
                      fontWeight: "700",
                    }}
                  >
                    + {t("addLocation")}
                  </Text>
                </Pressable>
              </View>
              {clientLocations.length === 0 ? (
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: 12,
                    marginBottom: 14,
                  }}
                >
                  {t("noLocationsYet")}
                </Text>
              ) : (
                <View style={styles.chipsRow}>
                  {clientLocations.map((l) => (
                    <SelectChip
                      key={l.locationId}
                      label={`${l.locationName} (${l.city})`}
                      selected={locationId === l.locationId}
                      onPress={() => {
                        setLocationId(l.locationId);
                        setLocationName(l.locationName);
                      }}
                    />
                  ))}
                </View>
              )}
            </>
          ) : null}

          <AppInput
            label={t("plantName")}
            value={plantName}
            onChangeText={setPlantName}
            placeholder="e.g. Temple Main RO Plant"
          />

          <Text style={[styles.label, { color: colors.text }]}>
            {t("plantType")}
          </Text>
          <View style={styles.chipsRow}>
            {PLANT_TYPES.map((pt) => (
              <SelectChip
                key={pt}
                label={pt}
                selected={plantType === pt}
                onPress={() => {
                  setPlantType(pt);
                  if (pt === "Domestic RO" && capacityLph === "500")
                    setCapacityLph("15");
                }}
              />
            ))}
          </View>

          <AppInput
            label={t("capacityLph")}
            value={capacityLph}
            onChangeText={(v) => setCapacityLph(v.replace(/\D/g, ""))}
            keyboardType="number-pad"
            placeholder={isDomestic ? "15" : "500"}
          />

          <AppInput
            label={t("maxProductTds")}
            value={maxProductTds}
            onChangeText={(v) => setMaxProductTds(v.replace(/\D/g, ""))}
            keyboardType="number-pad"
            placeholder="100"
          />

          {/* Commercial Pressure Thresholds (auto-hidden for Domestic RO) */}
          {!isDomestic ? (
            <View style={styles.row2}>
              <View style={{ flex: 1 }}>
                <AppInput
                  label={t("minPressure")}
                  value={minPressure}
                  onChangeText={(v) =>
                    setMinPressure(v.replace(/[^0-9.]/g, ""))
                  }
                  keyboardType="decimal-pad"
                  placeholder="6"
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppInput
                  label={t("maxPressure")}
                  value={maxPressure}
                  onChangeText={(v) =>
                    setMaxPressure(v.replace(/[^0-9.]/g, ""))
                  }
                  keyboardType="decimal-pad"
                  placeholder="14"
                />
              </View>
            </View>
          ) : null}

          <Text style={[styles.label, { color: colors.text }]}>
            {t("maintenanceScheduleLabel")}
          </Text>
          <View style={styles.chipsRow}>
            {[
              { days: "", label: t("noFixedSchedule") },
              { days: "1", label: t("scheduleDaily") },
              { days: "2", label: t("scheduleEvery2Days") },
              { days: "3", label: t("scheduleEvery3Days") },
              { days: "7", label: t("scheduleWeekly") },
            ].map((preset) => (
              <SelectChip
                key={preset.days || "none"}
                label={preset.label}
                selected={maintenanceIntervalDays === preset.days}
                onPress={() => setMaintenanceIntervalDays(preset.days)}
              />
            ))}
          </View>

          <AppInput
            label={t("customIntervalDaysLabel")}
            value={maintenanceIntervalDays}
            onChangeText={(v) =>
              setMaintenanceIntervalDays(v.replace(/\D/g, "").slice(0, 3))
            }
            keyboardType="number-pad"
            placeholder={t("customIntervalPlaceholder")}
          />

          <Text
            style={{
              color:
                Number(maintenanceIntervalDays) > 0
                  ? colors.primary
                  : colors.textMuted,
              fontSize: 12,
              fontWeight: "600",
              marginTop: -8,
              marginBottom: 14,
            }}
          >
            {Number(maintenanceIntervalDays) > 0
              ? t("schedulePreviewText").replace(
                  "{days}",
                  String(Math.floor(Number(maintenanceIntervalDays))),
                )
              : t("noSchedulePreviewText")}
          </Text>

          <Text style={[styles.label, { color: colors.text }]}>Status</Text>
          <View style={styles.chipsRow}>
            <SelectChip
              label={t("active")}
              selected={status === "active"}
              onPress={() => setStatus("active")}
            />
            <SelectChip
              label={t("underMaintenance")}
              selected={status === "under_maintenance"}
              onPress={() => setStatus("under_maintenance")}
            />
            <SelectChip
              label={t("inactive")}
              selected={status === "inactive"}
              onPress={() => setStatus("inactive")}
            />
          </View>

          <AppButton label={t("save")} onPress={handleSave} loading={saving} />
        </AppCard>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  backBtn: { padding: 6 },
  title: { fontSize: 22, fontWeight: "800" },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  label: { fontSize: 13, fontWeight: "700", marginBottom: 8 },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  row2: { flexDirection: "row", gap: 10 },
});
