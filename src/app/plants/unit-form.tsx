import {
    AppButton,
    AppCard,
    AppInput,
    AppScreen,
    SelectChip,
    StatusPill,
} from "@/components/ui/BaseUI";
import {
    buildDomesticRoTemplate,
    buildStandard11DeviceTemplate,
    createNextDeviceInstance,
    DEFAULT_MULTI_COUNTS,
    MultiDeviceCounts,
} from "@/constants/deviceTemplates";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    createPlantUnit,
    getUnitById,
    updatePlantUnit,
} from "@/services/assetService";
import {
    AssetStatus,
    DeviceStatus,
    PlantUnit,
    UnitDevice,
} from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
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

  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [unitName, setUnitName] = useState("");
  const [unitType, setUnitType] =
    useState<PlantUnit["unitType"]>("RO Skid / Machine");
  const [capacityLph, setCapacityLph] = useState(
    params.plantType === "Domestic RO" ? "15" : "500",
  );
  const [powerConfiguration, setPowerConfiguration] = useState(
    params.plantType === "Domestic RO"
      ? "Domestic Adapter (24V DC)"
      : "1:3 Model (1-Ph RWP + 3-Ph HPP)",
  );
  const [status, setStatus] = useState<AssetStatus>("active");
  const [counts, setCounts] = useState<MultiDeviceCounts>(DEFAULT_MULTI_COUNTS);
  const [devices, setDevices] = useState<UnitDevice[]>(() =>
    params.plantType === "Domestic RO"
      ? buildDomesticRoTemplate()
      : buildStandard11DeviceTemplate(DEFAULT_MULTI_COUNTS),
  );

  useEffect(() => {
    if (!isEdit || !params.unitId) return;
    const load = async () => {
      try {
        const existing = await getUnitById(params.unitId!);
        if (existing) {
          setUnitName(existing.unitName);
          setUnitType(existing.unitType);
          setCapacityLph(String(existing.capacityLph || ""));
          setPowerConfiguration(existing.powerConfiguration ?? "");
          setStatus(existing.status);
          setDevices(existing.devices ?? []);
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [isEdit, params.unitId]);

  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") return <Redirect href="/(tabs)/home" />;

  const adjustCount = (key: keyof MultiDeviceCounts, delta: number) => {
    const next = {
      ...counts,
      [key]: Math.max(1, Math.min(6, counts[key] + delta)),
    };
    setCounts(next);
    setDevices(buildStandard11DeviceTemplate(next));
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

  const addStableInstance = (
    category:
      | "micron_filter"
      | "filter_vessel"
      | "backwash_valve"
      | "ro_membrane",
  ) => {
    setDevices((prev) => [...prev, createNextDeviceInstance(prev, category)]);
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
      router.back();
    } catch {
      showNotice(t("roUnits"), t("errNetworkLogin"), "error");
    } finally {
      setSaving(false);
    }
  };

  const stepperItems: { key: keyof MultiDeviceCounts; label: string }[] = [
    { key: "micronFilters", label: t("micronFiltersCount") },
    { key: "filterVessels", label: t("filterVesselsCount") },
    { key: "backwashValves", label: t("backwashValvesCount") },
    { key: "membranes", label: t("membranesCount") },
  ];

  return (
    <AppScreen>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>
            {isEdit ? t("editUnit") : t("addUnit")}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            {params.plantName}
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

            <Text style={[styles.label, { color: colors.text }]}>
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

            <Text style={[styles.label, { color: colors.text }]}>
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

          {/* Device Template & Multi-Instance Stepper */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("devices")} ({devices.length})
            </Text>

            {!isEdit ? (
              <>
                <View style={styles.chipsRow}>
                  <SelectChip
                    label={t("applyStandardTemplate")}
                    selected={devices.length >= 11}
                    onPress={() =>
                      setDevices(buildStandard11DeviceTemplate(counts))
                    }
                  />
                  <SelectChip
                    label={t("applyDomesticTemplate")}
                    selected={devices.length === 4}
                    onPress={() => setDevices(buildDomesticRoTemplate())}
                  />
                </View>

                {devices.length >= 11
                  ? stepperItems.map((item) => (
                      <View
                        key={item.key}
                        style={[
                          styles.stepperRow,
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
                          {item.label}
                        </Text>
                        <View style={styles.stepperBtns}>
                          <Pressable
                            onPress={() => adjustCount(item.key, -1)}
                            style={[
                              styles.stepBtn,
                              { backgroundColor: colors.primarySoft },
                            ]}
                          >
                            <Ionicons
                              name="remove"
                              size={18}
                              color={colors.primary}
                            />
                          </Pressable>
                          <Text
                            style={[styles.stepVal, { color: colors.text }]}
                          >
                            {counts[item.key]}
                          </Text>
                          <Pressable
                            onPress={() => adjustCount(item.key, 1)}
                            style={[
                              styles.stepBtn,
                              { backgroundColor: colors.primary },
                            ]}
                          >
                            <Ionicons name="add" size={18} color="#FFFFFF" />
                          </Pressable>
                        </View>
                      </View>
                    ))
                  : null}
              </>
            ) : (
              /* Edit mode: Stable Numbering Rule (+ adds next ID without renumbering existing) */
              <View style={styles.chipsRow}>
                <SelectChip
                  label="+ Micron Filter"
                  selected={false}
                  onPress={() => addStableInstance("micron_filter")}
                />
                <SelectChip
                  label="+ Filter Vessel"
                  selected={false}
                  onPress={() => addStableInstance("filter_vessel")}
                />
                <SelectChip
                  label="+ RO Membrane"
                  selected={false}
                  onPress={() => addStableInstance("ro_membrane")}
                />
              </View>
            )}

            {/* Preview & Tap-to-Toggle Device Status */}
            <View style={{ marginTop: 10 }}>
              {devices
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
                          fontWeight: "700",
                          fontSize: 13,
                        }}
                      >
                        {d.sequenceOrder}. {d.deviceLabel}
                      </Text>
                      <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                        {d.deviceId} • {d.subType}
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
                ))}
            </View>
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
  label: { fontSize: 13, fontWeight: "700", marginBottom: 8 },
  sectionTitle: { fontSize: 15, fontWeight: "800", marginBottom: 10 },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  stepperBtns: { flexDirection: "row", alignItems: "center", gap: 12 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  stepVal: {
    fontSize: 16,
    fontWeight: "800",
    minWidth: 20,
    textAlign: "center",
  },
  devRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    borderBottomWidth: 1,
    gap: 8,
  },
});
