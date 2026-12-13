import {
  AppButton,
  AppCard,
  AppInput,
  AppScreen,
  SelectChip,
  StatusPill,
} from "@/components/ui/BaseUI";
import {
  buildUnitDevicesFromStoreSelection,
  createUnitDeviceFromStoreItem,
} from "@/constants/deviceTemplates";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
  createPlantUnit,
  getUnitById,
  updatePlantUnit,
} from "@/services/assetService";
import { getStoreDevicesForPlantType } from "@/services/inventoryService";
import {
  AssetStatus,
  DeviceStatus,
  InventoryItem,
  PlantUnit,
  UnitDevice,
} from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const UNIT_TYPES: PlantUnit["unitType"][] = [
  "RO Skid / Machine",
  "Water Softener",
  "DM Plant",
  "UV / Ozonation Unit",
  "Water Cooler / ATM",
  "Other",
];

const POWER_CONFIGS = [
  "1:3 Model (1-Ph RWP + 3-Ph HPP)",
  "Full 1-Phase (230V)",
  "Full 3-Phase (415V)",
  "Domestic Adapter (24V DC)",
];

export default function UnitFormScreen() {
  const params = useLocalSearchParams<{
    unitId?: string;
    plantId: string;
    plantName: string;
    plantType?: string;
    clientId: string;
    locationId: string;
  }>();
  const isEdit = Boolean(params.unitId);
  const isDomestic = params.plantType === "Domestic RO";

  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [unitName, setUnitName] = useState("");
  const [unitType, setUnitType] =
    useState<PlantUnit["unitType"]>("RO Skid / Machine");
  const [capacityLph, setCapacityLph] = useState(isDomestic ? "15" : "500");
  const [powerConfiguration, setPowerConfiguration] = useState(
    isDomestic
      ? "Domestic Adapter (24V DC)"
      : "1:3 Model (1-Ph RWP + 3-Ph HPP)",
  );
  const [status, setStatus] = useState<AssetStatus>("active");

  // Store-linked devices catalog + selected quantities
  const [storeDevices, setStoreDevices] = useState<InventoryItem[]>([]);
  const [deviceSearch, setDeviceSearch] = useState("");
  const [countsByItemId, setCountsByItemId] = useState<Record<string, number>>(
    {},
  );
  const [devices, setDevices] = useState<UnitDevice[]>([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [catalog, existing] = await Promise.all([
          getStoreDevicesForPlantType(params.plantType),
          isEdit && params.unitId
            ? getUnitById(params.unitId)
            : Promise.resolve(null),
        ]);

        setStoreDevices(catalog);

        if (existing) {
          setUnitName(existing.unitName);
          setUnitType(existing.unitType);
          setCapacityLph(String(existing.capacityLph || ""));
          setPowerConfiguration(existing.powerConfiguration ?? "");
          setStatus(existing.status);
          setDevices(existing.devices ?? []);
        }
      } catch {
        showNotice(t("roUnits"), t("errNetworkLogin"), "error");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [isEdit, params.unitId, params.plantType, isDomestic, t]);

  const filteredStoreDevices = useMemo(() => {
    const q = deviceSearch.trim().toLowerCase();
    if (!q) return storeDevices;
    return storeDevices.filter(
      (item) =>
        item.itemName.toLowerCase().includes(q) ||
        (item.brandAndModel ?? "").toLowerCase().includes(q) ||
        (item.subType ?? "").toLowerCase().includes(q) ||
        (item.workerPurposeNote ?? "").toLowerCase().includes(q) ||
        (item.notes ?? "").toLowerCase().includes(q),
    );
  }, [storeDevices, deviceSearch]);

  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") return <Redirect href="/(tabs)/home" />;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(`/plants/${params.plantId}` as never);
  };

  // Create Mode: adjust Store device count stepper and rebuild water-flow list
  const adjustCreateCount = (itemId: string, delta: number) => {
    const nextCounts = {
      ...countsByItemId,
      [itemId]: Math.max(0, Math.min(8, (countsByItemId[itemId] ?? 0) + delta)),
    };
    setCountsByItemId(nextCounts);
    setDevices(buildUnitDevicesFromStoreSelection(storeDevices, nextCounts));
  };

  // Edit Mode: append new stable instance without renumbering existing devices
  const appendStoreDeviceInEdit = (item: InventoryItem) => {
    setDevices((prev) => [...prev, createUnitDeviceFromStoreItem(item, prev)]);
  };

  const cycleDeviceStatus = (deviceId: string) => {
    const order: DeviceStatus[] = ["active", "faulty", "inactive"];
    setDevices((prev) =>
      prev.map((d) => {
        if (d.deviceId !== deviceId) return d;
        const nextStatus = order[(order.indexOf(d.status) + 1) % order.length];
        return { ...d, status: nextStatus };
      }),
    );
  };

  const handleSave = async () => {
    if (!unitName.trim()) {
      showNotice(t("roUnits"), t("errRequiredField"), "warning");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        plantId: params.plantId,
        plantName: params.plantName,
        clientId: params.clientId,
        locationId: params.locationId,
        unitName,
        unitType,
        capacityLph: Number(capacityLph) || 0,
        powerConfiguration,
        devices,
        status,
      };
      if (isEdit && params.unitId) {
        await updatePlantUnit(params.unitId, payload, session);
      } else {
        await createPlantUnit(payload, session);
      }
      showNotice(t("roUnits"), t("savedSuccessfully"), "success");
      handleBack();
    } catch {
      showNotice(t("roUnits"), t("errNetworkLogin"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppScreen>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>
            {isEdit ? t("editUnit") : t("addUnit")}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            {params.plantName} • {params.plantType ?? "Commercial RO"}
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
          <AppCard>
            <AppInput
              label={t("unitName")}
              value={unitName}
              onChangeText={setUnitName}
              placeholder="e.g. Main RO - 500 LPH (1:3 Model)"
            />

            <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
              {t("unitType")}
            </Text>
            <View style={styles.chipsRow}>
              {UNIT_TYPES.map((ut) => (
                <SelectChip
                  key={ut}
                  label={ut}
                  selected={unitType === ut}
                  onPress={() => setUnitType(ut)}
                />
              ))}
            </View>

            <AppInput
              label={t("capacityLph")}
              value={capacityLph}
              onChangeText={(v) => setCapacityLph(v.replace(/\D/g, ""))}
              keyboardType="number-pad"
            />

            <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
              {t("powerConfig")}
            </Text>
            <View style={styles.chipsRow}>
              {POWER_CONFIGS.map((pc) => (
                <SelectChip
                  key={pc}
                  label={pc}
                  selected={powerConfiguration === pc}
                  onPress={() => setPowerConfiguration(pc)}
                />
              ))}
            </View>
          </AppCard>

          {/* Store-Linked RO Device Selector */}
          <AppCard>
            <View style={styles.rowBetween}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("storeDevicesSection")} ({storeDevices.length})
              </Text>
            </View>

            {storeDevices.length === 0 ? (
              <View style={{ gap: 10, marginVertical: 6 }}>
                <Text style={{ color: colors.textMuted, fontSize: 12.5 }}>
                  {t("noStoreDevicesFound")}
                </Text>
                <AppButton
                  label={`+ ${t("addPart")}`}
                  variant="outline"
                  onPress={() => router.push("/store/item-form" as never)}
                />
              </View>
            ) : (
              <>
                <View
                  style={[
                    styles.searchBox,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name="search-outline"
                    size={17}
                    color={colors.textMuted}
                  />
                  <TextInput
                    value={deviceSearch}
                    onChangeText={setDeviceSearch}
                    placeholder={t("search")}
                    placeholderTextColor={colors.textMuted}
                    style={[styles.searchInput, { color: colors.text }]}
                  />
                  {deviceSearch ? (
                    <Pressable onPress={() => setDeviceSearch("")}>
                      <Ionicons
                        name="close-circle"
                        size={17}
                        color={colors.textMuted}
                      />
                    </Pressable>
                  ) : null}
                </View>

                {filteredStoreDevices.map((item) => {
                  const qty = countsByItemId[item.itemId] ?? 0;
                  const existingCount = devices.filter(
                    (d) => d.inventoryItemId === item.itemId,
                  ).length;
                  const desc =
                    item.workerPurposeNote ||
                    item.notes ||
                    item.technicalSpecs ||
                    item.brandAndModel ||
                    "";

                  return (
                    <View
                      key={item.itemId}
                      style={[
                        styles.catalogRow,
                        { borderBottomColor: colors.divider },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.partValueTitle,
                            { color: colors.text },
                          ]}
                        >
                          {item.itemName}
                        </Text>
                        {desc ? (
                          <Text
                            style={{
                              color: colors.textMuted,
                              fontSize: 12,
                              marginTop: 2,
                            }}
                            numberOfLines={2}
                          >
                            {desc}
                          </Text>
                        ) : null}
                      </View>

                      {!isEdit ? (
                        <View style={styles.stepperBtns}>
                          <Pressable
                            onPress={() => adjustCreateCount(item.itemId, -1)}
                            style={[
                              styles.stepBtn,
                              { backgroundColor: colors.primarySoft },
                            ]}
                          >
                            <Ionicons
                              name="remove"
                              size={16}
                              color={colors.primary}
                            />
                          </Pressable>
                          <Text
                            style={[styles.stepVal, { color: colors.text }]}
                          >
                            {qty}
                          </Text>
                          <Pressable
                            onPress={() => adjustCreateCount(item.itemId, 1)}
                            style={[
                              styles.stepBtn,
                              { backgroundColor: colors.primary },
                            ]}
                          >
                            <Ionicons name="add" size={16} color="#FFFFFF" />
                          </Pressable>
                        </View>
                      ) : (
                        <Pressable
                          onPress={() => appendStoreDeviceInEdit(item)}
                          style={[
                            styles.addBadgeBtn,
                            { backgroundColor: colors.primarySoft },
                          ]}
                        >
                          <Text
                            style={{
                              color: colors.primary,
                              fontSize: 12,
                              fontWeight: "800",
                            }}
                          >
                            {t("addFromStoreBtn")}
                            {existingCount > 0 ? ` (${existingCount})` : ""}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })}
              </>
            )}
          </AppCard>

          {/* Configured Unit Devices Preview */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("selectedUnitDevices")} ({devices.length})
            </Text>

            {devices.length === 0 ? (
              <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                {t("noUnitsYet")}
              </Text>
            ) : (
              devices
                .slice()
                .sort((a, b) => a.sequenceOrder - b.sequenceOrder)
                .map((d) => (
                  <Pressable
                    key={d.deviceId}
                    onPress={() => cycleDeviceStatus(d.deviceId)}
                    style={[
                      styles.devRow,
                      { borderBottomColor: colors.divider },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          color: colors.text,
                          fontWeight: "800",
                          fontSize: 13.5,
                        }}
                      >
                        {d.sequenceOrder}. {d.deviceLabel}
                      </Text>
                      <Text
                        style={{
                          color: colors.textMuted,
                          fontSize: 11.5,
                          marginTop: 2,
                        }}
                      >
                        {d.deviceId}
                        {d.subType ? ` • ${d.subType}` : ""}
                        {d.inventoryItemId ? ` • ${t("linkedStoreTag")}` : ""}
                      </Text>
                    </View>
                    <StatusPill
                      label={d.status}
                      tone={
                        d.status === "active"
                          ? "success"
                          : d.status === "faulty"
                            ? "danger"
                            : "neutral"
                      }
                    />
                  </Pressable>
                ))
            )}
          </AppCard>

          <AppButton label={t("save")} onPress={handleSave} loading={saving} />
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
    marginBottom: 16,
  },
  backBtn: { padding: 6 },
  title: { fontSize: 22, fontWeight: "800" },
  keyLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.55,
    marginBottom: 8,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },
  sectionTitle: { fontSize: 15.5, fontWeight: "800" },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 14 },
  catalogRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  partValueTitle: { fontSize: 14, fontWeight: "800" },
  stepperBtns: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: {
    fontSize: 15,
    fontWeight: "800",
    minWidth: 18,
    textAlign: "center",
  },
  addBadgeBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  devRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: 1,
    gap: 8,
  },
});
