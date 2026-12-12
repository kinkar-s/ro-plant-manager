import { DeviceActionType, DeviceCategory, UnitDevice } from "@/types/models";

export interface MultiDeviceCounts {
  micronFilters: number; // 1, 2, 3+
  filterVessels: number; // 1, 2, 3+
  backwashValves: number; // 1, 2, 3+
  membranes: number; // 1, 2, 3+
}

export const DEFAULT_MULTI_COUNTS: MultiDeviceCounts = {
  micronFilters: 2,
  filterVessels: 2,
  backwashValves: 2,
  membranes: 1,
};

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
  custom: ["inspect", "service", "repair", "replace"],
};

const VESSEL_SUBTYPES = ["PSF - Sand", "ACF - Carbon", "Media Vessel"];

export function buildStandard11DeviceTemplate(
  counts: MultiDeviceCounts = DEFAULT_MULTI_COUNTS,
): UnitDevice[] {
  const devices: UnitDevice[] = [];
  let seq = 1;

  // 1. Control Panel
  devices.push({
    deviceId: "PANEL_1",
    sequenceOrder: seq++,
    deviceCategory: "control_panel",
    instanceNumber: 1,
    deviceLabel: "Control Panel (LCM RO Controller)",
    subType: "1:3 Model",
    brandAndModel: "LCM Intelligent RO Controller",
    technicalSpecs: "1-Ph RWP + 3-Ph HPP Protection",
    allowedActions: DEVICE_ALLOWED_ACTIONS.control_panel,
    workerPurposeNote:
      "Controls auto start/stop, pump amp protection, and flushing.",
    status: "active",
  });

  // 2. Raw Water Pump (RWP)
  devices.push({
    deviceId: "RWP_1",
    sequenceOrder: seq++,
    deviceCategory: "raw_water_pump",
    instanceNumber: 1,
    deviceLabel: "Raw Water Pump (RWP)",
    subType: "0.5 HP 1-Phase",
    brandAndModel: "C.R.I. DORA 50",
    technicalSpecs: "240V, Max 2.5 A",
    allowedActions: DEVICE_ALLOWED_ACTIONS.raw_water_pump,
    workerPurposeNote:
      "Pushes raw water from storage tank through sand/carbon vessels.",
    status: "active",
  });

  // 3. Repeatable Filter Vessels (PSF / ACF)
  const vesselCount = Math.max(1, counts.filterVessels);
  for (let i = 1; i <= vesselCount; i++) {
    const mediaType = VESSEL_SUBTYPES[i - 1] ?? `Media Vessel #${i}`;
    devices.push({
      deviceId: `FV_${i}`,
      sequenceOrder: seq++,
      deviceCategory: "filter_vessel",
      instanceNumber: i,
      deviceLabel: `Filter Vessel #${i} (${mediaType})`,
      subType: mediaType,
      brandAndModel: "LCM FRP Pressure Vessel 1248",
      technicalSpecs: "Max 10 Bar",
      allowedActions: DEVICE_ALLOWED_ACTIONS.filter_vessel,
      consumableName: i === 1 ? "Silica Sand / Pebbles" : "Activated Carbon",
      workerPurposeNote:
        "Traps mud, chlorine, and odor; requires regular backwash.",
      status: "active",
    });
  }

  // 4. Repeatable Auto / Manual Backwash Valves (MPV)
  const mpvCount = Math.max(1, counts.backwashValves);
  for (let i = 1; i <= mpvCount; i++) {
    devices.push({
      deviceId: `MPV_${i}`,
      sequenceOrder: seq++,
      deviceCategory: "backwash_valve",
      instanceNumber: i,
      deviceLabel: `Auto Backwash Valve #${i} (MPV)`,
      subType: "Auto Multiport Valve",
      brandAndModel: "RX DICOM / Runxin Auto MPV",
      allowedActions: DEVICE_ALLOWED_ACTIONS.backwash_valve,
      workerPurposeNote:
        "Runs automatic backwash & fast rinse cycles on filter vessels.",
      status: "active",
    });
  }

  // 5. Dosing Pump (DP)
  devices.push({
    deviceId: "DP_1",
    sequenceOrder: seq++,
    deviceCategory: "dosing_pump",
    instanceNumber: 1,
    deviceLabel: "Antiscalant Dosing Pump (DP)",
    subType: "Electronic Metering Pump",
    brandAndModel: "Initiative e-dose",
    allowedActions: DEVICE_ALLOWED_ACTIONS.dosing_pump,
    consumableName: "Antiscalant Chemical",
    workerPurposeNote:
      "Doses antiscalant to prevent membrane scaling; check drum & air lock.",
    status: "active",
  });

  // 6. Repeatable Micron Filters (MF)
  const mfCount = Math.max(1, counts.micronFilters);
  for (let i = 1; i <= mfCount; i++) {
    devices.push({
      deviceId: `MF_${i}`,
      sequenceOrder: seq++,
      deviceCategory: "micron_filter",
      instanceNumber: i,
      deviceLabel: `Micron Filter #${i}`,
      subType: "5-Micron PP Spun",
      brandAndModel: '20" Big Blue Jumbo Housing (Red Air Button)',
      allowedActions: DEVICE_ALLOWED_ACTIONS.micron_filter,
      consumableName: '20" Big Blue 5-Micron PP Spun Filter',
      workerPurposeNote:
        "Final fine filtration before HPP; press red button to release air.",
      status: "active",
    });
  }

  // 7. Low Pressure Switch (LPS)
  devices.push({
    deviceId: "LPS_1",
    sequenceOrder: seq++,
    deviceCategory: "low_pressure_switch",
    instanceNumber: 1,
    deviceLabel: "Low Pressure Switch (LPS)",
    subType: "Cut-off Switch",
    brandAndModel: "LEFOO Pressure Control (LF5508)",
    allowedActions: DEVICE_ALLOWED_ACTIONS.low_pressure_switch,
    workerPurposeNote:
      "Protects High Pressure Pump by tripping on low inlet water pressure.",
    status: "active",
  });

  // 8. High Pressure Pump (HPP)
  devices.push({
    deviceId: "HPP_1",
    sequenceOrder: seq++,
    deviceCategory: "high_pressure_pump",
    instanceNumber: 1,
    deviceLabel: "High Pressure Pump (HPP)",
    subType: "2 HP 3-Phase Vertical",
    brandAndModel: "C.R.I. Vertical Pump",
    technicalSpecs: "415V, 3.90 A, 8–12 kg/cm²",
    allowedActions: DEVICE_ALLOWED_ACTIONS.high_pressure_pump,
    workerPurposeNote:
      "Generates high pressure needed to push water through RO membranes.",
    status: "active",
  });

  // 9. Repeatable RO Membrane Housings
  const memCount = Math.max(1, counts.membranes);
  for (let i = 1; i <= memCount; i++) {
    devices.push({
      deviceId: `MEM_${i}`,
      sequenceOrder: seq++,
      deviceCategory: "ro_membrane",
      instanceNumber: i,
      deviceLabel: `RO Membrane Housing #${i}`,
      subType: "4040 / 8040 Membrane",
      brandAndModel: "UKL Instruments Housing",
      allowedActions: DEVICE_ALLOWED_ACTIONS.ro_membrane,
      consumableName: "4040 RO Membrane",
      workerPurposeNote:
        "Removes dissolved salts (TDS) to produce pure drinking water.",
      status: "active",
    });
  }

  // 10. Membrane Wash Valve (FSV)
  devices.push({
    deviceId: "FSV_1",
    sequenceOrder: seq++,
    deviceCategory: "membrane_wash_valve",
    instanceNumber: 1,
    deviceLabel: "Membrane Wash Valve (FSV)",
    subType: "Auto Flush Solenoid",
    brandAndModel: "Uflow Solenoid Valve",
    technicalSpecs: "230V AC, 8W, IP65",
    allowedActions: DEVICE_ALLOWED_ACTIONS.membrane_wash_valve,
    workerPurposeNote:
      "Flushes salt deposits off RO membranes automatically on start/stop.",
    status: "active",
  });

  // 11. Rotameters & Round Pressure Gauges
  devices.push({
    deviceId: "GAUGE_1",
    sequenceOrder: seq++,
    deviceCategory: "rotameters_gauges",
    instanceNumber: 1,
    deviceLabel: "Rotameters & Pressure Gauges",
    subType: "RO & Reject Flow + 2 Round Gauges",
    brandAndModel: "LCM 15P10 / 15P20 + 0–20 kg/cm² Gauges",
    allowedActions: DEVICE_ALLOWED_ACTIONS.rotameters_gauges,
    workerPurposeNote:
      "Shows RO/Reject LPH flow and inlet/membrane operating pressure.",
    status: "active",
  });

  return devices;
}

export function buildDomesticRoTemplate(): UnitDevice[] {
  return [
    {
      deviceId: "MF_1",
      sequenceOrder: 1,
      deviceCategory: "micron_filter",
      instanceNumber: 1,
      deviceLabel: "Pre-Filter / Sediment Filter",
      subType: '10" Inline Sediment',
      allowedActions: DEVICE_ALLOWED_ACTIONS.micron_filter,
      consumableName: '10" Inline Sediment Filter',
      status: "active",
    },
    {
      deviceId: "MF_2",
      sequenceOrder: 2,
      deviceCategory: "micron_filter",
      instanceNumber: 2,
      deviceLabel: "Pre-Carbon Filter",
      subType: '10" Inline Carbon',
      allowedActions: DEVICE_ALLOWED_ACTIONS.micron_filter,
      consumableName: '10" Inline Carbon Filter',
      status: "active",
    },
    {
      deviceId: "MEM_1",
      sequenceOrder: 3,
      deviceCategory: "ro_membrane",
      instanceNumber: 1,
      deviceLabel: "Domestic RO Membrane",
      subType: "75 / 80 GPD Membrane",
      allowedActions: DEVICE_ALLOWED_ACTIONS.ro_membrane,
      consumableName: "80 GPD Domestic RO Membrane",
      status: "active",
    },
    {
      deviceId: "MF_3",
      sequenceOrder: 4,
      deviceCategory: "micron_filter",
      instanceNumber: 3,
      deviceLabel: "Post-Carbon / Mineral Cartridge",
      subType: "Inline Post-Carbon",
      allowedActions: DEVICE_ALLOWED_ACTIONS.micron_filter,
      consumableName: "Post-Carbon Cartridge",
      status: "active",
    },
  ];
}

/**
 * Stable numbering helper: when adding a new repeatable device to an existing unit,
 * always pick max(instanceNumber) + 1 so retired devices are never renumbered.
 */
export function createNextDeviceInstance(
  existingDevices: UnitDevice[],
  category:
    | "micron_filter"
    | "filter_vessel"
    | "backwash_valve"
    | "ro_membrane",
): UnitDevice {
  const prefixMap = {
    micron_filter: {
      prefix: "MF",
      label: "Micron Filter",
      sub: "5-Micron PP Spun",
    },
    filter_vessel: {
      prefix: "FV",
      label: "Filter Vessel",
      sub: "Media Vessel",
    },
    backwash_valve: {
      prefix: "MPV",
      label: "Auto Backwash Valve",
      sub: "Auto MPV",
    },
    ro_membrane: {
      prefix: "MEM",
      label: "RO Membrane Housing",
      sub: "4040 Membrane",
    },
  };
  const cfg = prefixMap[category];
  const sameCategory = existingDevices.filter(
    (d) => d.deviceCategory === category,
  );
  const nextNum =
    sameCategory.reduce((max, d) => Math.max(max, d.instanceNumber), 0) + 1;
  const nextSeq =
    existingDevices.reduce((max, d) => Math.max(max, d.sequenceOrder), 0) + 1;

  return {
    deviceId: `${cfg.prefix}_${nextNum}`,
    sequenceOrder: nextSeq,
    deviceCategory: category,
    instanceNumber: nextNum,
    deviceLabel: `${cfg.label} #${nextNum}`,
    subType: cfg.sub,
    allowedActions: DEVICE_ALLOWED_ACTIONS[category],
    status: "active",
  };
}
