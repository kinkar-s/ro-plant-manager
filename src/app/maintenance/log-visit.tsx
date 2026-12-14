import {
  AppButton,
  AppCard,
  AppInput,
  AppScreen,
  HeroBanner,
  SelectChip,
  StatusPill,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { useSync } from "@/context/SyncContext";
import { resolvePartImageSource } from "@/constants/partAssetImages";
import {
  getCachedWorkerAssets,
  getPlantById,
  getUnitById,
} from "@/services/assetService";
import {
  ImageProcessError,
  pickImageFromCamera,
  pickImageFromGallery,
  prepareSmallImageDataUri,
} from "@/services/imageService";
import {
  fetchAndCacheActiveInventory,
  getCachedActiveInventory,
} from "@/services/inventoryService";
import {
  getMaintenanceLogsByUnit,
  MaintenanceServiceError,
  submitMaintenanceVisitOnline,
} from "@/services/maintenanceService";
import {
  AdhocExpenseItem,
  DeviceActionLog,
  DeviceActionType,
  InventoryItem,
  MaintenanceLog,
  MaintenancePhoto,
  PartUsedLog,
  Plant,
  PlantHealthChecks,
  PlantUnit,
  UnitDevice,
  VisitType,
} from "@/types/models";
import { showNotice } from "@/utils/alerts";
import {
  buildOperationalReadings,
  computeRoMetrics,
  generateLocalMaintenanceId,
  getLocalDateString,
  getLocalMonthString,
  parseOptionalNumber,
} from "@/utils/roCalculations";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

const COMMERCIAL_VISIT_TYPES: VisitType[] = [
  "Routine Reading & Check",
  "Filter Cleaning / Replacement",
  "Vessel Backwash / Media",
  "Preventive Maintenance",
  "Breakdown Repair",
  "Membrane Service",
  "Pump / Electrical",
  "General Maintenance",
];

const DOMESTIC_VISIT_TYPES: VisitType[] = [
  "Domestic RO Service",
  "Filter Cleaning / Replacement",
  "Breakdown Repair",
  "Membrane Service",
  "General Maintenance",
];

const PANEL_ERRORS = ["None", "LP", "OL", "DR", "UV", "OV"];

const PHOTO_TAGS: MaintenancePhoto["tag"][] = [
  "Before",
  "After",
  "Replaced Part",
  "Problem / Damage",
];

// Maps allowedActions values to normalized past-tense tokens used by maintenanceService device-age tracking
const ACTION_STORE_MAP: Record<DeviceActionType, string> = {
  clean: "cleaned",
  replace: "replaced",
  backwash: "backwashed",
  media_replace: "media_replace",
  flush: "flush",
  chemical_wash: "chemical_wash",
  inspect: "inspected",
  service: "serviced",
  repair: "repaired",
};

const ACTION_LABEL_MAP: Record<DeviceActionType, string> = {
  clean: "Clean",
  replace: "Replace",
  backwash: "Backwash",
  media_replace: "Media Replace",
  flush: "Flush",
  chemical_wash: "Chem Wash",
  inspect: "Inspect",
  service: "Service",
  repair: "Repair",
};

interface ExpenseDraftRow {
  id: string;
  title: string;
  amount: string;
}

export default function LogVisitScreen() {
  const { plantId, unitId } = useLocalSearchParams<{
    plantId: string;
    unitId: string;
  }>();
  const { session, isOnline } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const { queueVisitOffline } = useSync();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [plant, setPlant] = useState<Plant | null>(null);
  const [unit, setUnit] = useState<PlantUnit | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [prevVisit, setPrevVisit] = useState<MaintenanceLog | null>(null);

  // Visit Type & Readings
  const [visitType, setVisitType] = useState<VisitType>(
    "Routine Reading & Check",
  );
  const [skipReadings, setSkipReadings] = useState(false);
  const [rawTds, setRawTds] = useState("");
  const [productTds, setProductTds] = useState("");
  const [afterServiceTds, setAfterServiceTds] = useState("");
  const [roFlowLph, setRoFlowLph] = useState("");
  const [rejectFlowLph, setRejectFlowLph] = useState("");
  const [runningHours, setRunningHours] = useState("");
  const [inletPressure, setInletPressure] = useState("");
  const [membranePressure, setMembranePressure] = useState("");
  const [panelErrorCode, setPanelErrorCode] = useState("None");
  const [readingRemarks, setReadingRemarks] = useState("");

  // 7-Step Plant Health Checks (Commercial RO)
  const [plantChecks, setPlantChecks] = useState<PlantHealthChecks>({
    dosingDrumLevel: "proper",
    dosingPumpAirLock: false,
    dosingPumpSoundAndWorking: "normal",
    autoBackwashWorking: "working_auto",
    rawWaterTankStatus: "proper",
    productWaterTankStatus: "proper",
  });

  // Device Actions
  const [deviceActions, setDeviceActions] = useState<DeviceActionLog[]>([]);
  const [showOtherDevices, setShowOtherDevices] = useState(false);

  // Replaced Parts (Store Auto-Deduct)
  const [partsUsed, setPartsUsed] = useState<PartUsedLog[]>([]);
  const [partModalOpen, setPartModalOpen] = useState(false);
  const [partSearch, setPartSearch] = useState("");

  // Ad-Hoc Expenses
  const [expenses, setExpenses] = useState<ExpenseDraftRow[]>([]);

  // Visit Photos (Max 2, compressed Base64)
  const [photos, setPhotos] = useState<MaintenancePhoto[]>([]);
  const [selectedPhotoTag, setSelectedPhotoTag] =
    useState<MaintenancePhoto["tag"]>("After");
  const [processingPhoto, setProcessingPhoto] = useState(false);

  // Work & Problem Notes
  const [problemDescription, setProblemDescription] = useState("");
  const [workPerformed, setWorkPerformed] = useState("");

  useEffect(() => {
    if (!plantId || !unitId) {
      setLoading(false);
      return;
    }

    const loadContext = async () => {
      setLoading(true);
      try {
        let loadedPlant: Plant | null = null;
        let loadedUnit: PlantUnit | null = null;

        if (isOnline) {
          const [p, u, inv, unitLogs] = await Promise.all([
            getPlantById(plantId),
            getUnitById(unitId),
            fetchAndCacheActiveInventory(),
            getMaintenanceLogsByUnit(unitId),
          ]);
          loadedPlant = p;
          loadedUnit = u;
          setInventory(inv);
          setPrevVisit(unitLogs[0] ?? null);
        } else {
          const [cachedAssets, cachedInv] = await Promise.all([
            getCachedWorkerAssets(),
            getCachedActiveInventory(),
          ]);
          loadedPlant =
            cachedAssets?.plants.find((p) => p.plantId === plantId) ?? null;
          loadedUnit =
            cachedAssets?.unitsByPlantId[plantId]?.find(
              (u) => u.unitId === unitId,
            ) ?? null;
          setInventory(cachedInv);
        }

        setPlant(loadedPlant);
        setUnit(loadedUnit);
        if (loadedPlant?.plantType === "Domestic RO") {
          setVisitType("Domestic RO Service");
        }
      } catch {
        const [cachedAssets, cachedInv] = await Promise.all([
          getCachedWorkerAssets(),
          getCachedActiveInventory(),
        ]);
        const fallbackPlant =
          cachedAssets?.plants.find((p) => p.plantId === plantId) ?? null;
        const fallbackUnit =
          cachedAssets?.unitsByPlantId[plantId]?.find(
            (u) => u.unitId === unitId,
          ) ?? null;
        setPlant(fallbackPlant);
        setUnit(fallbackUnit);
        setInventory(cachedInv);
      } finally {
        setLoading(false);
      }
    };

    void loadContext();
  }, [plantId, unitId, isOnline]);

  const isDomestic = plant?.plantType === "Domestic RO";

  const liveMetrics = useMemo(
    () =>
      computeRoMetrics({
        productWaterTds: parseOptionalNumber(productTds),
        afterServiceProductTds: parseOptionalNumber(afterServiceTds),
        roFlowLph: parseOptionalNumber(roFlowLph),
        rejectFlowLph: parseOptionalNumber(rejectFlowLph),
        runningHours: parseOptionalNumber(runningHours),
        membranePressure: parseOptionalNumber(membranePressure),
        thresholds: plant?.thresholds,
        isDomestic,
      }),
    [
      productTds,
      afterServiceTds,
      roFlowLph,
      rejectFlowLph,
      runningHours,
      membranePressure,
      plant?.thresholds,
      isDomestic,
    ],
  );

  const activeDevices = useMemo(
    () =>
      (unit?.devices ?? [])
        .filter((d) => d.status !== "inactive")
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder),
    [unit],
  );

  const primaryDevices = useMemo(
    () =>
      activeDevices.filter((d) =>
        ["micron_filter", "filter_vessel", "ro_membrane"].includes(
          d.deviceCategory,
        ),
      ),
    [activeDevices],
  );

  const secondaryDevices = useMemo(
    () =>
      activeDevices.filter(
        (d) =>
          !["micron_filter", "filter_vessel", "ro_membrane"].includes(
            d.deviceCategory,
          ),
      ),
    [activeDevices],
  );

  const micronFilters = useMemo(
    () => activeDevices.filter((d) => d.deviceCategory === "micron_filter"),
    [activeDevices],
  );

  const filteredInventory = useMemo(() => {
    const q = partSearch.trim().toLowerCase();
    if (!q) return inventory;
    return inventory.filter(
      (i) =>
        i.itemName.toLowerCase().includes(q) ||
        (i.category ?? "").toLowerCase().includes(q),
    );
  }, [inventory, partSearch]);

  const totalExpenseInr = useMemo(
    () =>
      expenses.reduce((sum, row) => {
        const amt = Number(row.amount);
        return sum + (Number.isFinite(amt) && amt > 0 ? amt : 0);
      }, 0),
    [expenses],
  );

  if (!session) return <Redirect href="/login" />;
  if (session.role === "store_manager") return <Redirect href="/(tabs)/home" />;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/maintenance" as never);
  };

  // Toggle an action on a specific device
  const toggleDeviceAction = (dev: UnitDevice, action: DeviceActionType) => {
    const normalized = ACTION_STORE_MAP[action];
    const alreadyExists = deviceActions.some(
      (a) => a.deviceId === dev.deviceId && a.actionTaken === normalized,
    );

    setDeviceActions((prev) =>
      alreadyExists
        ? prev.filter(
            (a) =>
              !(a.deviceId === dev.deviceId && a.actionTaken === normalized),
          )
        : [
            ...prev,
            {
              deviceId: dev.deviceId,
              deviceLabel: dev.deviceLabel,
              deviceCategory: dev.deviceCategory,
              actionTaken: normalized,
            },
          ],
    );

    // Smart FK Auto-Link: pre-tag linked Store part on Replace / Media Replace
    if (
      !alreadyExists &&
      (action === "replace" || action === "media_replace") &&
      dev.inventoryItemId
    ) {
      const linkedItem = inventory.find(
        (i) => i.itemId === dev.inventoryItemId,
      );
      if (linkedItem && (!isOnline || linkedItem.currentStock > 0)) {
        setPartsUsed((prev) => {
          const exists = prev.find((p) => p.itemId === linkedItem.itemId);
          if (exists) {
            return prev.map((p) =>
              p.itemId === linkedItem.itemId
                ? {
                    ...p,
                    quantity: p.quantity + 1,
                    deviceId: p.deviceId ?? dev.deviceId,
                    deviceLabel: p.deviceLabel ?? dev.deviceLabel,
                  }
                : p,
            );
          }
          return [
            ...prev,
            {
              itemId: linkedItem.itemId,
              itemName: linkedItem.itemName,
              unit: linkedItem.unit,
              quantity: 1,
              deviceId: dev.deviceId,
              deviceLabel: dev.deviceLabel,
              stockHistoryId: null,
              stockSyncFlag: "pending",
            },
          ];
        });
      }
    }
  };

  const applyAllMicronFilters = (action: "clean" | "replace") => {
    const normalized = ACTION_STORE_MAP[action];
    setDeviceActions((prev) => {
      const allSelected = micronFilters.every((mf) =>
        prev.some(
          (a) => a.deviceId === mf.deviceId && a.actionTaken === normalized,
        ),
      );
      const filtered = prev.filter(
        (a) =>
          !(
            a.deviceCategory === "micron_filter" && a.actionTaken === normalized
          ),
      );
      if (allSelected) return filtered;
      const added: DeviceActionLog[] = micronFilters.map((mf) => ({
        deviceId: mf.deviceId,
        deviceLabel: mf.deviceLabel,
        deviceCategory: mf.deviceCategory,
        actionTaken: normalized,
      }));
      return [...filtered, ...added];
    });
  };

  // Add Store Part to partsUsed[]
  const handleSelectPart = (item: InventoryItem) => {
    if (isOnline && item.currentStock <= 0) {
      showNotice(item.itemName, t("outOfStock"), "warning");
      return;
    }
    setPartsUsed((prev) => {
      const existing = prev.find((p) => p.itemId === item.itemId);
      if (existing) {
        return prev.map((p) =>
          p.itemId === item.itemId ? { ...p, quantity: p.quantity + 1 } : p,
        );
      }
      return [
        ...prev,
        {
          itemId: item.itemId,
          itemName: item.itemName,
          unit: item.unit,
          quantity: 1,
          stockHistoryId: null,
          stockSyncFlag: "pending",
        },
      ];
    });
    setPartModalOpen(false);
    setPartSearch("");
  };

  const adjustPartQty = (itemId: string, delta: number) => {
    setPartsUsed((prev) =>
      prev
        .map((p) =>
          p.itemId === itemId ? { ...p, quantity: p.quantity + delta } : p,
        )
        .filter((p) => p.quantity > 0),
    );
  };

  const assignPartDevice = (itemId: string, dev: UnitDevice | null) => {
    setPartsUsed((prev) =>
      prev.map((p) =>
        p.itemId === itemId
          ? {
              ...p,
              deviceId: dev?.deviceId,
              deviceLabel: dev?.deviceLabel,
            }
          : p,
      ),
    );
  };

  // Ad-Hoc Expense helpers
  const addExpenseRow = () => {
    setExpenses((prev) => [
      ...prev,
      { id: String(Date.now() + Math.random()), title: "", amount: "" },
    ]);
  };

  const updateExpenseRow = (
    id: string,
    field: "title" | "amount",
    value: string,
  ) => {
    setExpenses((prev) =>
      prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)),
    );
  };

  const removeExpenseRow = (id: string) => {
    setExpenses((prev) => prev.filter((row) => row.id !== id));
  };

  // Zero-Cost Compressed Visit Photos (Max 2)
  const handleAddPhoto = async (source: "camera" | "gallery") => {
    if (photos.length >= 2) return;
    const picked =
      source === "camera"
        ? await pickImageFromCamera()
        : await pickImageFromGallery();

    if (picked.permissionDenied) {
      showNotice(
        t("photosSection"),
        source === "camera"
          ? t("errCameraPermission")
          : t("errGalleryPermission"),
        "warning",
      );
      return;
    }
    if (!picked.uri) return;

    setProcessingPhoto(true);
    try {
      const dataUri = await prepareSmallImageDataUri(picked.uri);
      setPhotos((prev) => [...prev, { tag: selectedPhotoTag, url: dataUri }]);
    } catch (err) {
      const msg =
        err instanceof ImageProcessError && err.code === "too_large"
          ? t("errImageTooLarge")
          : t("errImageProcess");
      showNotice(t("photosSection"), msg, "error");
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleSubmit = async () => {
    if (!plant || !unit || !session) return;

    const rawTdsVal = parseOptionalNumber(rawTds);
    const prodTdsVal = parseOptionalNumber(productTds);

    if (!skipReadings && (rawTdsVal === null || prodTdsVal === null)) {
      showNotice(t("readingsSection"), t("errTdsRequired"), "warning");
      return;
    }

    if (visitType === "Breakdown Repair" && !problemDescription.trim()) {
      showNotice(t("workNotesSection"), t("errProblemRequired"), "warning");
      return;
    }

    const cleanedExpenses: AdhocExpenseItem[] = expenses
      .filter((e) => e.title.trim() && Number(e.amount) > 0)
      .map((e) => ({
        title: e.title.trim(),
        amountInr: Number(e.amount),
      }));

    const readings =
      !skipReadings && rawTdsVal !== null && prodTdsVal !== null
        ? buildOperationalReadings({
            rawWaterTds: rawTdsVal,
            productWaterTds: prodTdsVal,
            afterServiceProductTds: parseOptionalNumber(afterServiceTds),
            roFlowLph: parseOptionalNumber(roFlowLph),
            rejectFlowLph: parseOptionalNumber(rejectFlowLph),
            runningHours: parseOptionalNumber(runningHours),
            inletPressure: parseOptionalNumber(inletPressure),
            membranePressure: parseOptionalNumber(membranePressure),
            panelErrorCode,
            readingRemarks,
            thresholds: plant.thresholds,
            isDomestic,
          })
        : null;

    const hasMaintenanceWork =
      deviceActions.length > 0 ||
      partsUsed.length > 0 ||
      cleanedExpenses.length > 0 ||
      Boolean(problemDescription.trim()) ||
      Boolean(workPerformed.trim());

    const nowIso = new Date().toISOString();
    const draft: MaintenanceLog = {
      maintenanceId: generateLocalMaintenanceId(),
      clientId: plant.clientId,
      clientName: plant.clientName,
      locationId: plant.locationId,
      locationName: plant.locationName,
      plantId: plant.plantId,
      plantName: plant.plantName,
      unitId: unit.unitId,
      unitName: unit.unitName,
      plantType: plant.plantType,
      maintenanceDate: getLocalDateString(),
      maintenanceMonth: getLocalMonthString(),
      performedAt: nowIso,
      visitType,
      hasReadings: Boolean(readings),
      hasMaintenanceWork,
      performedByUserId: session.userId,
      performedByName: session.fullName,
      performedByMobile: session.mobileNumber,
      performedByRole: session.role === "admin" ? "admin" : "worker",
      readings,
      plantChecks: isDomestic ? null : plantChecks,
      deviceActions,
      partsUsed,
      problemDescription: problemDescription.trim(),
      workPerformed: workPerformed.trim(),
      adhocExpenses: cleanedExpenses,
      totalAdhocExpenseInr: cleanedExpenses.reduce(
        (sum, item) => sum + item.amountInr,
        0,
      ),
      expensePaidToWorker: false,
      expensePaidAt: null,
      photos,
      reviewStatus: "submitted",
      syncStatus: isOnline ? "synced" : "pending_sync",
      createdAt: nowIso,
    };

    setSubmitting(true);
    try {
      if (isOnline) {
        try {
          await submitMaintenanceVisitOnline(draft, { isOfflineSync: false });
          showNotice(t("logVisitTitle"), t("visitSavedMsg"), "success");
          handleBack();
          return;
        } catch (err) {
          if (err instanceof MaintenanceServiceError) {
            showNotice(t("logVisitTitle"), t(err.translationKey), "error");
            return;
          }
          // Network drop mid-submit: safely save to offline queue so data is never lost
          await queueVisitOffline(draft);
          showNotice(t("logVisitTitle"), t("savedOfflineMsg"), "warning");
          handleBack();
          return;
        }
      } else {
        await queueVisitOffline(draft);
        showNotice(t("logVisitTitle"), t("savedOfflineMsg"), "info");
        handleBack();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const renderDeviceBlock = (dev: UnitDevice) => (
    <View
      key={dev.deviceId}
      style={[styles.deviceItem, { borderBottomColor: colors.divider }]}
    >
      <Text style={[styles.deviceName, { color: colors.text }]}>
        {dev.sequenceOrder}. {dev.deviceLabel}
      </Text>
      {dev.subType ? (
        <Text
          style={{ color: colors.textMuted, fontSize: 11, marginBottom: 6 }}
        >
          {dev.subType}
        </Text>
      ) : null}
      <View style={styles.chipRow}>
        {dev.allowedActions.map((act) => {
          const normalized = ACTION_STORE_MAP[act];
          const selected = deviceActions.some(
            (a) => a.deviceId === dev.deviceId && a.actionTaken === normalized,
          );
          return (
            <SelectChip
              key={act}
              label={ACTION_LABEL_MAP[act]}
              selected={selected}
              onPress={() => toggleDeviceAction(dev, act)}
            />
          );
        })}
      </View>
    </View>
  );

  return (
    <AppScreen>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {t("logVisitTitle")}
        </Text>
        <StatusPill
          label={isOnline ? t("online") : t("offline")}
          tone={isOnline ? "success" : "warning"}
        />
      </View>

      {loading ? (
        <AppCard>
          <ActivityIndicator
            color={colors.primary}
            style={{ marginVertical: 20 }}
          />
        </AppCard>
      ) : !plant || !unit ? (
        <AppCard>
          <Text style={{ color: colors.textMuted }}>{t("noUnitsYet")}</Text>
        </AppCard>
      ) : (
        <>
          <HeroBanner
            eyebrow={`${plant.plantCode} • ${plant.plantType.toUpperCase()}`}
            title={`${plant.plantName} — ${unit.unitName}`}
            subtitle={`${plant.clientName} • ${plant.locationName} • ${unit.capacityLph} LPH`}
          />

          {/* Previous Visit Quick Reference */}
          <AppCard style={{ padding: 12 }}>
            <Text style={[styles.refTitle, { color: colors.primary }]}>
              {t("previousVisitRef")}
            </Text>
            {prevVisit ? (
              <Text
                style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}
              >
                {prevVisit.maintenanceDate} • {prevVisit.visitType}
                {prevVisit.readings
                  ? ` • TDS ${prevVisit.readings.rawWaterTds}→${
                      prevVisit.readings.afterServiceProductTds ??
                      prevVisit.readings.productWaterTds
                    } ppm`
                  : ""}
                {prevVisit.readings?.runningHours
                  ? ` • ${prevVisit.readings.runningHours} hrs`
                  : ""}
              </Text>
            ) : (
              <Text
                style={{ color: colors.textMuted, fontSize: 12, marginTop: 4 }}
              >
                {t("noPreviousVisit")}
              </Text>
            )}
          </AppCard>

          {/* 1. Visit Type */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("visitTypeLabel")}
            </Text>
            <View style={styles.chipRow}>
              {(isDomestic ? DOMESTIC_VISIT_TYPES : COMMERCIAL_VISIT_TYPES).map(
                (vt) => (
                  <SelectChip
                    key={vt}
                    label={vt}
                    selected={visitType === vt}
                    onPress={() => setVisitType(vt)}
                  />
                ),
              )}
            </View>
          </AppCard>

          {/* 2. Adaptive RO Operational Readings */}
          <AppCard>
            <View style={styles.rowBetween}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.text, marginBottom: 0 },
                ]}
              >
                {t("readingsSection")}
              </Text>
              <SelectChip
                label={t("skipReadings")}
                selected={skipReadings}
                onPress={() => setSkipReadings((prev) => !prev)}
              />
            </View>

            {!skipReadings ? (
              <View style={{ marginTop: 14 }}>
                <View style={styles.row2}>
                  <View style={{ flex: 1 }}>
                    <AppInput
                      label={t("rawTdsLabel")}
                      value={rawTds}
                      onChangeText={(v) => setRawTds(v.replace(/[^0-9.]/g, ""))}
                      keyboardType="decimal-pad"
                      placeholder="e.g. 950"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <AppInput
                      label={t("productTdsLabel")}
                      value={productTds}
                      onChangeText={(v) =>
                        setProductTds(v.replace(/[^0-9.]/g, ""))
                      }
                      keyboardType="decimal-pad"
                      placeholder={`Max ${plant.thresholds?.maxProductTds ?? 100}`}
                    />
                  </View>
                </View>

                <AppInput
                  label={t("afterServiceTdsLabel")}
                  value={afterServiceTds}
                  onChangeText={(v) =>
                    setAfterServiceTds(v.replace(/[^0-9.]/g, ""))
                  }
                  keyboardType="decimal-pad"
                  placeholder="Optional post-service reading"
                />

                {liveMetrics.isTdsAlert ? (
                  <View
                    style={[
                      styles.alertBanner,
                      { backgroundColor: colors.dangerSoft },
                    ]}
                  >
                    <Ionicons name="warning" size={16} color={colors.danger} />
                    <Text
                      style={{
                        color: colors.danger,
                        fontSize: 12,
                        fontWeight: "700",
                        flex: 1,
                      }}
                    >
                      {t("tdsAlertWarning")}
                    </Text>
                  </View>
                ) : null}

                {/* Commercial RO Only: Flow, Running Hours, Auto Total Litres, Gauges & Panel Error */}
                {!isDomestic ? (
                  <>
                    <View style={styles.row2}>
                      <View style={{ flex: 1 }}>
                        <AppInput
                          label={t("roFlowLabel")}
                          value={roFlowLph}
                          onChangeText={(v) =>
                            setRoFlowLph(v.replace(/[^0-9.]/g, ""))
                          }
                          keyboardType="decimal-pad"
                          placeholder="e.g. 500"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <AppInput
                          label={t("rejectFlowLabel")}
                          value={rejectFlowLph}
                          onChangeText={(v) =>
                            setRejectFlowLph(v.replace(/[^0-9.]/g, ""))
                          }
                          keyboardType="decimal-pad"
                          placeholder="e.g. 400"
                        />
                      </View>
                    </View>

                    <AppInput
                      label={t("runningHoursLabel")}
                      value={runningHours}
                      onChangeText={(v) =>
                        setRunningHours(v.replace(/[^0-9.]/g, ""))
                      }
                      keyboardType="decimal-pad"
                      placeholder="e.g. 4.5"
                    />

                    {/* Auto-Calculated Total Litres & Recovery % Box */}
                    {liveMetrics.calculatedTotalLitres !== null ||
                    liveMetrics.recoveryPercent !== null ? (
                      <View
                        style={[
                          styles.calcBox,
                          { backgroundColor: colors.primarySoft },
                        ]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{ color: colors.textMuted, fontSize: 11 }}
                          >
                            {t("calcTotalLitres")}
                          </Text>
                          <Text
                            style={{
                              color: colors.primary,
                              fontSize: 18,
                              fontWeight: "800",
                              fontVariant: ["tabular-nums"],
                            }}
                          >
                            {liveMetrics.calculatedTotalLitres ?? "--"} L
                          </Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text
                            style={{ color: colors.textMuted, fontSize: 11 }}
                          >
                            {t("calcRecovery")}
                          </Text>
                          <Text
                            style={{
                              color: colors.primary,
                              fontSize: 18,
                              fontWeight: "800",
                              fontVariant: ["tabular-nums"],
                            }}
                          >
                            {liveMetrics.recoveryPercent !== null
                              ? `${liveMetrics.recoveryPercent}%`
                              : "--"}
                          </Text>
                        </View>
                      </View>
                    ) : null}

                    <View style={styles.row2}>
                      <View style={{ flex: 1 }}>
                        <AppInput
                          label={t("inletPressureLabel")}
                          value={inletPressure}
                          onChangeText={(v) =>
                            setInletPressure(v.replace(/[^0-9.]/g, ""))
                          }
                          keyboardType="decimal-pad"
                          placeholder="e.g. 2.5"
                        />
                      </View>
                      <View style={{ flex: 1 }}>
                        <AppInput
                          label={t("membranePressureLabel")}
                          value={membranePressure}
                          onChangeText={(v) =>
                            setMembranePressure(v.replace(/[^0-9.]/g, ""))
                          }
                          keyboardType="decimal-pad"
                          placeholder="e.g. 10"
                        />
                      </View>
                    </View>

                    {liveMetrics.isPressureAlert ? (
                      <View
                        style={[
                          styles.alertBanner,
                          { backgroundColor: colors.dangerSoft },
                        ]}
                      >
                        <Ionicons
                          name="warning"
                          size={16}
                          color={colors.danger}
                        />
                        <Text
                          style={{
                            color: colors.danger,
                            fontSize: 12,
                            fontWeight: "700",
                            flex: 1,
                          }}
                        >
                          {liveMetrics.pressureStatus === "too_high"
                            ? t("pressureHighWarning")
                            : t("pressureLowWarning")}
                        </Text>
                      </View>
                    ) : null}

                    <Text style={[styles.subLabel, { color: colors.text }]}>
                      {t("panelErrorLabel")}
                    </Text>
                    <View style={[styles.chipRow, { marginBottom: 14 }]}>
                      {PANEL_ERRORS.map((code) => (
                        <SelectChip
                          key={code}
                          label={code}
                          selected={panelErrorCode === code}
                          onPress={() => setPanelErrorCode(code)}
                        />
                      ))}
                    </View>
                  </>
                ) : null}

                <AppInput
                  label={t("readingRemarksLabel")}
                  value={readingRemarks}
                  onChangeText={setReadingRemarks}
                  placeholder="Taste, odor, clarity, or gauge notes"
                />
              </View>
            ) : null}
          </AppCard>

          {/* 3. 7-Step Plant Health Checks (Commercial RO Only) */}
          {!isDomestic ? (
            <AppCard>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                {t("plantChecksSection")}
              </Text>

              <Text style={[styles.subLabel, { color: colors.text }]}>
                {t("dosingDrumLabel")}
              </Text>
              <View style={[styles.chipRow, { marginBottom: 12 }]}>
                {(
                  [
                    ["proper", "statusProper"],
                    ["low", "statusLow"],
                    ["refilled", "statusRefilled"],
                  ] as const
                ).map(([val, key]) => (
                  <SelectChip
                    key={val}
                    label={t(key)}
                    selected={plantChecks.dosingDrumLevel === val}
                    onPress={() =>
                      setPlantChecks((p) => ({ ...p, dosingDrumLevel: val }))
                    }
                  />
                ))}
              </View>

              <Text style={[styles.subLabel, { color: colors.text }]}>
                {t("dosingAirLockLabel")}
              </Text>
              <View style={[styles.chipRow, { marginBottom: 12 }]}>
                <SelectChip
                  label={t("statusNoAir")}
                  selected={!plantChecks.dosingPumpAirLock}
                  onPress={() =>
                    setPlantChecks((p) => ({ ...p, dosingPumpAirLock: false }))
                  }
                />
                <SelectChip
                  label={t("statusAirBled")}
                  selected={plantChecks.dosingPumpAirLock}
                  onPress={() =>
                    setPlantChecks((p) => ({ ...p, dosingPumpAirLock: true }))
                  }
                />
              </View>

              <Text style={[styles.subLabel, { color: colors.text }]}>
                {t("dosingSoundLabel")}
              </Text>
              <View style={[styles.chipRow, { marginBottom: 12 }]}>
                {(
                  [
                    ["normal", "statusNormal"],
                    ["abnormal_sound", "statusAbnormalSound"],
                    ["not_working", "statusNotWorking"],
                  ] as const
                ).map(([val, key]) => (
                  <SelectChip
                    key={val}
                    label={t(key)}
                    selected={plantChecks.dosingPumpSoundAndWorking === val}
                    onPress={() =>
                      setPlantChecks((p) => ({
                        ...p,
                        dosingPumpSoundAndWorking: val,
                      }))
                    }
                  />
                ))}
              </View>

              <Text style={[styles.subLabel, { color: colors.text }]}>
                {t("autoBackwashLabel")}
              </Text>
              <View style={[styles.chipRow, { marginBottom: 12 }]}>
                {(
                  [
                    ["working_auto", "statusWorkingAuto"],
                    ["checked_manually", "statusCheckedManual"],
                    ["issue_found", "statusIssueFound"],
                  ] as const
                ).map(([val, key]) => (
                  <SelectChip
                    key={val}
                    label={t(key)}
                    selected={plantChecks.autoBackwashWorking === val}
                    onPress={() =>
                      setPlantChecks((p) => ({
                        ...p,
                        autoBackwashWorking: val,
                      }))
                    }
                  />
                ))}
              </View>

              <Text style={[styles.subLabel, { color: colors.text }]}>
                {t("rawTankLabel")}
              </Text>
              <View style={[styles.chipRow, { marginBottom: 12 }]}>
                {(
                  [
                    ["proper", "statusProper"],
                    ["low", "statusLow"],
                    ["empty", "statusEmpty"],
                  ] as const
                ).map(([val, key]) => (
                  <SelectChip
                    key={val}
                    label={t(key)}
                    selected={plantChecks.rawWaterTankStatus === val}
                    onPress={() =>
                      setPlantChecks((p) => ({
                        ...p,
                        rawWaterTankStatus: val,
                      }))
                    }
                  />
                ))}
              </View>

              <Text style={[styles.subLabel, { color: colors.text }]}>
                {t("productTankLabel")}
              </Text>
              <View style={styles.chipRow}>
                {(
                  [
                    ["proper", "statusProper"],
                    ["filling", "statusFilling"],
                    ["low_empty", "statusEmpty"],
                  ] as const
                ).map(([val, key]) => (
                  <SelectChip
                    key={val}
                    label={t(key)}
                    selected={plantChecks.productWaterTankStatus === val}
                    onPress={() =>
                      setPlantChecks((p) => ({
                        ...p,
                        productWaterTankStatus: val,
                      }))
                    }
                  />
                ))}
              </View>
            </AppCard>
          ) : null}

          {/* 4. Device Maintenance Actions */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("deviceActionsSection")} ({deviceActions.length})
            </Text>

            {/* Quick All-MF Shortcuts */}
            {micronFilters.length > 1 ? (
              <View style={[styles.chipRow, { marginBottom: 12 }]}>
                <SelectChip
                  label={`${t("allMfsQuick")}: Clean`}
                  selected={micronFilters.every((mf) =>
                    deviceActions.some(
                      (a) =>
                        a.deviceId === mf.deviceId &&
                        a.actionTaken === "cleaned",
                    ),
                  )}
                  onPress={() => applyAllMicronFilters("clean")}
                />
                <SelectChip
                  label={`${t("allMfsQuick")}: Replace`}
                  selected={micronFilters.every((mf) =>
                    deviceActions.some(
                      (a) =>
                        a.deviceId === mf.deviceId &&
                        a.actionTaken === "replaced",
                    ),
                  )}
                  onPress={() => applyAllMicronFilters("replace")}
                />
              </View>
            ) : null}

            {primaryDevices.map(renderDeviceBlock)}

            {secondaryDevices.length > 0 ? (
              <View style={{ marginTop: 10 }}>
                <Pressable
                  onPress={() => setShowOtherDevices((p) => !p)}
                  style={styles.expandBtn}
                >
                  <Text
                    style={{
                      color: colors.primary,
                      fontWeight: "800",
                      fontSize: 13,
                    }}
                  >
                    {t("otherDevices")} ({secondaryDevices.length})
                  </Text>
                  <Ionicons
                    name={showOtherDevices ? "chevron-up" : "chevron-down"}
                    size={18}
                    color={colors.primary}
                  />
                </Pressable>
                {showOtherDevices
                  ? secondaryDevices.map(renderDeviceBlock)
                  : null}
              </View>
            ) : null}
          </AppCard>

          {/* 5. Replaced Parts (Auto-Deduct Store) */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("partsUsedSection")}
            </Text>

            {partsUsed.map((part) => (
              <View
                key={part.itemId}
                style={[styles.partRow, { borderBottomColor: colors.divider }]}
              >
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.text, fontWeight: "800" }}>
                      {part.itemName}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                      {part.quantity} {part.unit}
                    </Text>
                  </View>

                  <View style={styles.stepper}>
                    <Pressable
                      onPress={() => adjustPartQty(part.itemId, -1)}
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
                      style={{
                        color: colors.text,
                        fontWeight: "800",
                        minWidth: 20,
                        textAlign: "center",
                      }}
                    >
                      {part.quantity}
                    </Text>
                    <Pressable
                      onPress={() => adjustPartQty(part.itemId, 1)}
                      style={[
                        styles.stepBtn,
                        { backgroundColor: colors.primary },
                      ]}
                    >
                      <Ionicons name="add" size={16} color="#FFFFFF" />
                    </Pressable>
                  </View>
                </View>

                {/* Optional device tag for this replaced part */}
                {primaryDevices.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={{ gap: 6, marginTop: 8 }}
                  >
                    {primaryDevices.map((dev) => (
                      <SelectChip
                        key={dev.deviceId}
                        label={dev.deviceId}
                        selected={part.deviceId === dev.deviceId}
                        onPress={() =>
                          assignPartDevice(
                            part.itemId,
                            part.deviceId === dev.deviceId ? null : dev,
                          )
                        }
                      />
                    ))}
                  </ScrollView>
                ) : null}
              </View>
            ))}

            <View style={{ marginTop: 10 }}>
              <AppButton
                label={t("selectStorePart")}
                variant="outline"
                onPress={() => setPartModalOpen(true)}
              />
            </View>
          </AppCard>

          {/* 6. Ad-Hoc Maintenance Expenses (₹) */}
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
              {totalExpenseInr > 0 ? (
                <Text
                  style={{
                    color: colors.primary,
                    fontWeight: "800",
                    fontSize: 15,
                  }}
                >
                  ₹{totalExpenseInr}
                </Text>
              ) : null}
            </View>

            {expenses.map((row) => (
              <View key={row.id} style={styles.expenseRow}>
                <TextInput
                  value={row.title}
                  onChangeText={(v) => updateExpenseRow(row.id, "title", v)}
                  placeholder={t("expenseTitlePlaceholder")}
                  placeholderTextColor={colors.textMuted}
                  style={[
                    styles.expInput,
                    {
                      flex: 2,
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
                <TextInput
                  value={row.amount}
                  onChangeText={(v) =>
                    updateExpenseRow(
                      row.id,
                      "amount",
                      v.replace(/[^0-9.]/g, ""),
                    )
                  }
                  placeholder="₹"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="decimal-pad"
                  style={[
                    styles.expInput,
                    {
                      flex: 1,
                      backgroundColor: colors.surfaceMuted,
                      borderColor: colors.border,
                      color: colors.text,
                    },
                  ]}
                />
                <Pressable
                  onPress={() => removeExpenseRow(row.id)}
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

            <View style={{ marginTop: 10 }}>
              <AppButton
                label={t("addExpenseItem")}
                variant="outline"
                onPress={addExpenseRow}
              />
            </View>
          </AppCard>

          {/* 7. Visit Photos (Max 2, Zero-Cost Compressed Base64) */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("photosSection")} ({photos.length}/2)
            </Text>

            <View style={[styles.chipRow, { marginBottom: 12 }]}>
              {PHOTO_TAGS.map((tag) => (
                <SelectChip
                  key={tag}
                  label={tag}
                  selected={selectedPhotoTag === tag}
                  onPress={() => setSelectedPhotoTag(tag)}
                />
              ))}
            </View>

            {photos.length > 0 ? (
              <View style={styles.photoGrid}>
                {photos.map((photo, idx) => (
                  <View
                    key={`${photo.tag}_${idx}`}
                    style={[styles.photoTile, { borderColor: colors.border }]}
                  >
                    <Image
                      source={{ uri: photo.url }}
                      style={{ width: "100%", height: 110 }}
                      contentFit="cover"
                    />
                    <View style={styles.photoFooter}>
                      <Text
                        style={{
                          color: colors.text,
                          fontSize: 11,
                          fontWeight: "700",
                        }}
                      >
                        {photo.tag}
                      </Text>
                      <Pressable
                        onPress={() =>
                          setPhotos((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Ionicons
                          name="trash-outline"
                          size={15}
                          color={colors.danger}
                        />
                      </Pressable>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}

            {photos.length < 2 ? (
              <View style={styles.row2}>
                {Platform.OS !== "web" ? (
                  <View style={{ flex: 1 }}>
                    <AppButton
                      label={t("takePhoto")}
                      variant="outline"
                      loading={processingPhoto}
                      onPress={() => void handleAddPhoto("camera")}
                    />
                  </View>
                ) : null}
                <View style={{ flex: 1 }}>
                  <AppButton
                    label={t("chooseGallery")}
                    variant="outline"
                    loading={processingPhoto}
                    onPress={() => void handleAddPhoto("gallery")}
                  />
                </View>
              </View>
            ) : null}
          </AppCard>

          {/* 8. Work & Problem Notes */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("workNotesSection")}
            </Text>
            <AppInput
              label={t("problemDescLabel")}
              value={problemDescription}
              onChangeText={setProblemDescription}
              placeholder="Leakage, noise, trip, high TDS, etc."
              multiline
            />
            <AppInput
              label={t("workPerformedLabel")}
              value={workPerformed}
              onChangeText={setWorkPerformed}
              placeholder="Summary of checks, cleaning, or repairs done"
              multiline
            />
          </AppCard>

          <AppButton
            label={t("submitVisitBtn")}
            onPress={() => void handleSubmit()}
            loading={submitting}
          />
        </>
      )}

      {/* Store Parts Picker Modal */}
      <Modal
        visible={partModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPartModalOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {t("tabStore")}
              </Text>
              <Pressable onPress={() => setPartModalOpen(false)}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </View>

            <TextInput
              value={partSearch}
              onChangeText={setPartSearch}
              placeholder={t("search")}
              placeholderTextColor={colors.textMuted}
              style={[
                styles.modalSearch,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            <ScrollView style={{ maxHeight: 340 }}>
              {filteredInventory.length === 0 ? (
                <Text
                  style={{
                    color: colors.textMuted,
                    textAlign: "center",
                    paddingVertical: 18,
                  }}
                >
                  {t("noPartsAvailable")}
                </Text>
              ) : (
                filteredInventory.map((item) => {
                  const imageSource = resolvePartImageSource(item.imageUrl);
                  return (
                    <Pressable
                      key={item.itemId}
                      onPress={() => handleSelectPart(item)}
                      style={[
                        styles.modalPartRow,
                        { borderBottomColor: colors.divider },
                      ]}
                    >
                      {imageSource ? (
                      <Image
                        source={imageSource}
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: 8,
                          backgroundColor: colors.surfaceMuted,
                        }}
                        contentFit="cover"
                      />
                      ) : null}
                      <View style={{ flex: 1 }}>
                        <Text
                          style={{ color: colors.text, fontWeight: "700" }}
                        >
                          {item.itemName}
                        </Text>
                        <Text
                          style={{ color: colors.textMuted, fontSize: 12 }}
                        >
                          {item.category || "Other"}
                        </Text>
                      </View>
                      <StatusPill
                        label={`${item.currentStock} ${item.unit}`}
                        tone={item.currentStock > 0 ? "success" : "danger"}
                      />
                    </Pressable>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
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
  refTitle: { fontSize: 12, fontWeight: "800" },
  sectionTitle: { fontSize: 16, fontWeight: "800", marginBottom: 10 },
  subLabel: { fontSize: 13, fontWeight: "700", marginBottom: 6 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  row2: { flexDirection: "row", gap: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  calcBox: {
    flexDirection: "row",
    padding: 12,
    borderRadius: 12,
    marginBottom: 14,
    gap: 10,
  },
  deviceItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  deviceName: { fontSize: 13, fontWeight: "800", marginBottom: 4 },
  expandBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 8,
  },
  partRow: { paddingVertical: 10, borderBottomWidth: 1 },
  stepper: { flexDirection: "row", alignItems: "center", gap: 10 },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  expenseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
  },
  expInput: {
    height: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 14,
  },
  photoGrid: { flexDirection: "row", gap: 10, marginBottom: 12 },
  photoTile: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  photoFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(8, 19, 30, 0.58)",
    justifyContent: "center",
    padding: 18,
  },
  modalCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    maxWidth: 460,
    width: "100%",
    alignSelf: "center",
  },
  modalTitle: { fontSize: 17, fontWeight: "800" },
  modalSearch: {
    height: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginVertical: 12,
  },
  modalPartRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
});
