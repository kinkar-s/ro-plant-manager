import {
  DeviceActionType,
  DeviceCategory,
  InventoryItem,
  UnitDevice,
} from "@/types/models";

export const DEVICE_ALLOWED_ACTIONS: Record<
  DeviceCategory,
  DeviceActionType[]
> = {
  control_panel: ["inspect", "service", "repair", "replace"],
  raw_water_pump: ["inspect", "service", "repair", "replace"],
  filter_vessel: ["backwash", "media_replace", "repair"],
  backwash_valve: ["inspect", "service", "repair", "replace"],
  dosing_pump: ["inspect", "service", "repair", "replace"],
  micron_filter: ["clean", "replace"],
  low_pressure_switch: ["inspect", "service", "repair", "replace"],
  high_pressure_pump: ["inspect", "service", "repair", "replace"],
  ro_membrane: ["flush", "chemical_wash", "replace"],
  membrane_wash_valve: ["inspect", "service", "repair", "replace"],
  rotameters_gauges: ["inspect", "service", "repair", "replace"],
  pump_valve: ["inspect", "service", "repair", "replace"],
  custom: ["inspect", "service", "repair", "replace"],
};

export const DEVICE_CATEGORY_META: Record<
  DeviceCategory,
  { label: string; prefix: string; flowOrder: number }
> = {
  control_panel: { label: "Control Panel", prefix: "PANEL", flowOrder: 1 },
  raw_water_pump: { label: "Raw Water Pump", prefix: "RWP", flowOrder: 2 },
  filter_vessel: {
    label: "Filter Vessel (PSF / ACF)",
    prefix: "FV",
    flowOrder: 3,
  },
  backwash_valve: {
    label: "Backwash Valve (MPV)",
    prefix: "MPV",
    flowOrder: 4,
  },
  dosing_pump: { label: "Dosing Pump / NRV", prefix: "DP", flowOrder: 5 },
  micron_filter: { label: "Filter / Cartridge", prefix: "MF", flowOrder: 6 },
  low_pressure_switch: {
    label: "Pressure / Float Switch",
    prefix: "SW",
    flowOrder: 7,
  },
  high_pressure_pump: {
    label: "High Pressure Pump",
    prefix: "HPP",
    flowOrder: 8,
  },
  ro_membrane: { label: "RO Membrane / Housing", prefix: "MEM", flowOrder: 9 },
  membrane_wash_valve: {
    label: "Solenoid / Control Valve",
    prefix: "VLV",
    flowOrder: 10,
  },
  rotameters_gauges: {
    label: "Rotameter / Gauge / Sensor",
    prefix: "MTR",
    flowOrder: 11,
  },
  pump_valve: { label: "Pump & Valve", prefix: "PV", flowOrder: 8 },
  custom: { label: "Electrical, Meter & Other", prefix: "DEV", flowOrder: 12 },
};

export interface DeviceBehaviorGroup {
  canonicalCategory: DeviceCategory;
  label: string;
  actionHint: string;
  matches: DeviceCategory[];
}

export const DEVICE_BEHAVIOR_GROUPS: DeviceBehaviorGroup[] = [
  {
    canonicalCategory: "micron_filter",
    label: "Filter / Cartridge",
    actionHint: "Clean • Replace",
    matches: ["micron_filter"],
  },
  {
    canonicalCategory: "filter_vessel",
    label: "Filter Vessel (PSF / ACF)",
    actionHint: "Backwash • Media Replace • Repair",
    matches: ["filter_vessel"],
  },
  {
    canonicalCategory: "ro_membrane",
    label: "RO Membrane / Housing",
    actionHint: "Flush • Chem Wash • Replace",
    matches: ["ro_membrane"],
  },
  {
    canonicalCategory: "pump_valve",
    label: "Pump & Valve",
    actionHint: "Inspect • Service • Repair • Replace",
    matches: [
      "pump_valve",
      "raw_water_pump",
      "high_pressure_pump",
      "dosing_pump",
      "backwash_valve",
      "membrane_wash_valve",
    ],
  },
  {
    canonicalCategory: "custom",
    label: "Electrical, Meter & Other",
    actionHint: "Inspect • Service • Repair • Replace",
    matches: [
      "custom",
      "control_panel",
      "low_pressure_switch",
      "rotameters_gauges",
    ],
  },
];

// Backward-compatible 5-item list export
export const DEVICE_CATEGORY_LIST = DEVICE_BEHAVIOR_GROUPS.map((group) => ({
  category: group.canonicalCategory,
  label: group.label,
}));

export function getDeviceBehaviorGroup(
  category?: DeviceCategory,
): DeviceBehaviorGroup {
  if (!category) return DEVICE_BEHAVIOR_GROUPS[4];
  return (
    DEVICE_BEHAVIOR_GROUPS.find((g) => g.matches.includes(category)) ??
    DEVICE_BEHAVIOR_GROUPS[4]
  );
}

export function createUnitDeviceFromStoreItem(
  item: InventoryItem,
  existingDevices: UnitDevice[],
  customLabelSuffix?: string,
): UnitDevice {
  const category: DeviceCategory =
    item.deviceCategory && item.deviceCategory in DEVICE_CATEGORY_META
      ? item.deviceCategory
      : "custom";
  const meta = DEVICE_CATEGORY_META[category];

  const sameCategory = existingDevices.filter(
    (d) => d.deviceCategory === category,
  );
  const nextInstance =
    sameCategory.reduce((max, d) => Math.max(max, d.instanceNumber), 0) + 1;

  const sameStoreItemCount = existingDevices.filter(
    (d) => d.inventoryItemId === item.itemId,
  ).length;

  const nextSeq =
    existingDevices.reduce((max, d) => Math.max(max, d.sequenceOrder), 0) + 1;

  const suffix =
    customLabelSuffix ??
    (sameStoreItemCount > 0 ? ` #${sameStoreItemCount + 1}` : "");

  return {
    deviceId: `${meta.prefix}_${nextInstance}`,
    inventoryItemId: item.itemId,
    sequenceOrder: nextSeq,
    deviceCategory: category,
    instanceNumber: nextInstance,
    deviceLabel: `${item.itemName}${suffix}`,
    subType: item.subType || item.category || "",
    brandAndModel: item.brandAndModel || "",
    technicalSpecs: item.technicalSpecs || "",
    allowedActions: DEVICE_ALLOWED_ACTIONS[category],
    consumableName: item.consumableName || "",
    workerPurposeNote: item.workerPurposeNote || item.notes || "",
    status: "active",
  };
}

export function buildUnitDevicesFromStoreSelection(
  storeItems: InventoryItem[],
  countsByItemId: Record<string, number>,
): UnitDevice[] {
  const chosen = storeItems
    .filter((item) => (countsByItemId[item.itemId] ?? 0) > 0)
    .sort((a, b) => {
      const catA =
        a.deviceCategory && a.deviceCategory in DEVICE_CATEGORY_META
          ? a.deviceCategory
          : "custom";
      const catB =
        b.deviceCategory && b.deviceCategory in DEVICE_CATEGORY_META
          ? b.deviceCategory
          : "custom";
      const orderA = DEVICE_CATEGORY_META[catA].flowOrder;
      const orderB = DEVICE_CATEGORY_META[catB].flowOrder;
      if (orderA !== orderB) return orderA - orderB;
      return a.itemName.localeCompare(b.itemName);
    });

  const built: UnitDevice[] = [];
  for (const item of chosen) {
    const qty = Math.min(10, Math.max(0, countsByItemId[item.itemId] ?? 0));
    for (let i = 1; i <= qty; i++) {
      const suffix = qty > 1 ? ` #${i}` : "";
      built.push(createUnitDeviceFromStoreItem(item, built, suffix));
    }
  }
  return built;
}
