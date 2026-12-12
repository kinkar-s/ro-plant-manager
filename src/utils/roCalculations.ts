import { OperationalReadings, PlantThresholds } from "@/types/models";

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getLocalMonthString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function generateLocalMaintenanceId(): string {
  const dateCompact = getLocalDateString().replace(/-/g, "");
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `MAINT_${dateCompact}_${Date.now().toString(36).toUpperCase()}_${rand}`;
}

export function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const num = Number(trimmed);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export interface ComputedRoMetrics {
  calculatedTotalLitres: number | null;
  recoveryPercent: number | null;
  isTdsAlert: boolean;
  pressureStatus: "normal" | "too_high" | "too_low";
  isPressureAlert: boolean;
}

export function computeRoMetrics(params: {
  productWaterTds: number | null;
  afterServiceProductTds: number | null;
  roFlowLph: number | null;
  rejectFlowLph: number | null;
  runningHours: number | null;
  membranePressure: number | null;
  thresholds?: PlantThresholds;
  isDomestic: boolean;
}): ComputedRoMetrics {
  const maxProductTds = params.thresholds?.maxProductTds ?? 100;
  const minPressure = params.thresholds?.minOperatingPressure ?? 6;
  const maxPressure = params.thresholds?.maxOperatingPressure ?? 14;

  // Final TDS uses after-service reading if worker entered it, else productWaterTds
  const effectiveTds =
    params.afterServiceProductTds !== null
      ? params.afterServiceProductTds
      : params.productWaterTds;
  const isTdsAlert = effectiveTds !== null && effectiveTds > maxProductTds;

  if (params.isDomestic) {
    return {
      calculatedTotalLitres: null,
      recoveryPercent: null,
      isTdsAlert,
      pressureStatus: "normal",
      isPressureAlert: false,
    };
  }

  const calculatedTotalLitres =
    params.roFlowLph !== null && params.runningHours !== null
      ? Math.round(params.roFlowLph * params.runningHours)
      : null;

  const totalFlow =
    params.roFlowLph !== null && params.rejectFlowLph !== null
      ? params.roFlowLph + params.rejectFlowLph
      : 0;
  const recoveryPercent =
    params.roFlowLph !== null && params.rejectFlowLph !== null && totalFlow > 0
      ? Math.round((params.roFlowLph / totalFlow) * 1000) / 10
      : null;

  let pressureStatus: "normal" | "too_high" | "too_low" = "normal";
  if (params.membranePressure !== null) {
    if (params.membranePressure > maxPressure) {
      pressureStatus = "too_high";
    } else if (params.membranePressure < minPressure) {
      pressureStatus = "too_low";
    }
  }

  return {
    calculatedTotalLitres,
    recoveryPercent,
    isTdsAlert,
    pressureStatus,
    isPressureAlert: pressureStatus !== "normal",
  };
}

export function buildOperationalReadings(input: {
  rawWaterTds: number;
  productWaterTds: number;
  afterServiceProductTds: number | null;
  roFlowLph: number | null;
  rejectFlowLph: number | null;
  runningHours: number | null;
  inletPressure: number | null;
  membranePressure: number | null;
  panelErrorCode?: string;
  readingRemarks?: string;
  thresholds?: PlantThresholds;
  isDomestic: boolean;
}): OperationalReadings {
  const metrics = computeRoMetrics({
    productWaterTds: input.productWaterTds,
    afterServiceProductTds: input.afterServiceProductTds,
    roFlowLph: input.roFlowLph,
    rejectFlowLph: input.rejectFlowLph,
    runningHours: input.runningHours,
    membranePressure: input.membranePressure,
    thresholds: input.thresholds,
    isDomestic: input.isDomestic,
  });

  if (input.isDomestic) {
    return {
      rawWaterTds: input.rawWaterTds,
      productWaterTds: input.productWaterTds,
      afterServiceProductTds: input.afterServiceProductTds,
      isTdsAlert: metrics.isTdsAlert,
      isPressureAlert: false,
      readingRemarks: input.readingRemarks?.trim() || "",
    };
  }

  return {
    rawWaterTds: input.rawWaterTds,
    productWaterTds: input.productWaterTds,
    afterServiceProductTds: input.afterServiceProductTds,
    roFlowLph: input.roFlowLph,
    rejectFlowLph: input.rejectFlowLph,
    runningHours: input.runningHours,
    calculatedTotalLitres: metrics.calculatedTotalLitres,
    recoveryPercent: metrics.recoveryPercent,
    inletPressure: input.inletPressure,
    membranePressure: input.membranePressure,
    pressureStatus: metrics.pressureStatus,
    panelErrorCode: input.panelErrorCode?.trim() || "None",
    isTdsAlert: metrics.isTdsAlert,
    isPressureAlert: metrics.isPressureAlert,
    readingRemarks: input.readingRemarks?.trim() || "",
  };
}
