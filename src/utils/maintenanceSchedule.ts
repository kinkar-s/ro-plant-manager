import type { TranslationKey } from "@/constants/i18n";
import type { CardAccentName } from "@/constants/theme";
import type { MaintenanceLog, Plant, PlantUnit } from "@/types/models";
import { getLocalDateString } from "@/utils/roCalculations";

export type MaintenanceDueStatus =
  | "done_today"
  | "upcoming"
  | "due_tomorrow"
  | "due_today"
  | "first_due"
  | "overdue"
  | "none";

export interface LatestVisitRecord {
  unitId: string;
  plantId: string;
  maintenanceDate: string;
  performedByName: string;
  performedByRole?: string;
  performedAtMs: number;
  isPendingSync?: boolean;
}

export interface MaintenanceScheduleInfo {
  plantId: string;
  unitId?: string;
  hasSchedule: boolean;
  intervalDays: number;
  lastVisit: LatestVisitRecord | null;
  lastVisitDate: string | null;
  nextDueDate: string | null;
  daysUntilDue: number | null;
  overdueDays: number;
  status: MaintenanceDueStatus;
  priority: number;
  isUrgent: boolean;
  isDoneForCycle: boolean;
  unitsTotal?: number;
  unitsDueCount?: number;
}

export type PlantMaintenanceScheduleInfo = MaintenanceScheduleInfo;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function toMillis(value: unknown): number {
  if (!value) return 0;
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const ms = Date.parse(value);
    return Number.isFinite(ms) ? ms : 0;
  }
  if (typeof value === "object") {
    const v = value as {
      toMillis?: () => number;
      seconds?: number;
      nanoseconds?: number;
    };
    if (typeof v.toMillis === "function") return v.toMillis();
    if (typeof v.seconds === "number")
      return v.seconds * 1000 + Math.floor((v.nanoseconds ?? 0) / 1_000_000);
  }
  return 0;
}

function parseYmdLocal(ymd: string): Date | null {
  const parts = ymd.split("-").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function addDaysToYmd(ymd: string, days: number): string {
  const d = parseYmdLocal(ymd);
  if (!d) return ymd;
  d.setDate(d.getDate() + days);
  return getLocalDateString(d);
}

function diffCalendarDays(targetYmd: string, baseYmd: string): number {
  const target = parseYmdLocal(targetYmd);
  const base = parseYmdLocal(baseYmd);
  if (!target || !base) return 0;
  return Math.round((target.getTime() - base.getTime()) / MS_PER_DAY);
}

export function formatShortYmd(ymd?: string | null): string {
  if (!ymd) return "—";
  const d = parseYmdLocal(ymd);
  if (!d) return ymd;
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function isNewerVisit(
  candidate: LatestVisitRecord,
  existing?: LatestVisitRecord | null,
): boolean {
  if (!existing) return true;
  if (candidate.maintenanceDate !== existing.maintenanceDate)
    return candidate.maintenanceDate > existing.maintenanceDate;
  return candidate.performedAtMs >= existing.performedAtMs;
}

function extractVisitRecord(
  raw: Partial<MaintenanceLog> & {
    payload?: Partial<MaintenanceLog>;
    data?: Partial<MaintenanceLog>;
    form?: Partial<MaintenanceLog>;
    input?: Partial<MaintenanceLog>;
    createdAt?: unknown;
  },
  isPendingSync: boolean,
): LatestVisitRecord | null {
  const log = raw.unitId
    ? raw
    : (raw.payload ?? raw.data ?? raw.form ?? raw.input ?? raw);
  if (!log.unitId || !log.plantId || !log.maintenanceDate) return null;
  return {
    unitId: log.unitId,
    plantId: log.plantId,
    maintenanceDate: log.maintenanceDate,
    performedByName: log.performedByName || "Staff",
    performedByRole: log.performedByRole,
    performedAtMs:
      toMillis(log.performedAt ?? raw.createdAt) || Date.now(),
    isPendingSync,
  };
}

export function buildLatestVisitsByUnit(
  syncedLogs: Partial<MaintenanceLog>[] = [],
  pendingQueueItems: unknown[] = [],
  cachedLatestByUnit: Record<string, LatestVisitRecord> = {},
): Record<string, LatestVisitRecord> {
  const byUnit: Record<string, LatestVisitRecord> = { ...cachedLatestByUnit };
  syncedLogs.forEach((log) => {
    const rec = extractVisitRecord(log, false);
    if (rec && isNewerVisit(rec, byUnit[rec.unitId])) byUnit[rec.unitId] = rec;
  });
  pendingQueueItems.forEach((item) => {
    if (!item || typeof item !== "object") return;
    const rec = extractVisitRecord(
      item as Partial<MaintenanceLog> & { payload?: Partial<MaintenanceLog> },
      true,
    );
    if (rec && isNewerVisit(rec, byUnit[rec.unitId])) byUnit[rec.unitId] = rec;
  });
  return byUnit;
}

export function buildLatestVisitDateByPlant(
  syncedLogs: MaintenanceLog[] = [],
  pendingOfflineLogs: MaintenanceLog[] = [],
): Record<string, string> {
  const byPlant: Record<string, string> = {};
  [...syncedLogs, ...pendingOfflineLogs].forEach((log) => {
    if (log.plantId && log.maintenanceDate) {
      byPlant[log.plantId] =
        !byPlant[log.plantId] || log.maintenanceDate > byPlant[log.plantId]
          ? log.maintenanceDate
          : byPlant[log.plantId];
    }
  });
  return byPlant;
}

export function evaluateMaintenanceSchedule(
  plant: Pick<Plant, "plantId" | "maintenanceIntervalDays" | "lastMaintenanceDate" | "status">,
  latestVisit?: LatestVisitRecord | null,
  unitId?: string,
  todayStr: string = getLocalDateString(),
): MaintenanceScheduleInfo {
  const intervalDays = Math.floor(Number(plant.maintenanceIntervalDays ?? 0));
  const fallbackDate = !unitId ? plant.lastMaintenanceDate || null : null;
  const lastVisitDate = latestVisit?.maintenanceDate ?? fallbackDate;
  const base = {
    plantId: plant.plantId,
    unitId,
    intervalDays,
    lastVisit: latestVisit ?? null,
    lastVisitDate,
  };

  if (intervalDays <= 0 || plant.status === "inactive") {
    if (lastVisitDate && lastVisitDate >= todayStr) {
      return {
        ...base,
        hasSchedule: false,
        nextDueDate: null,
        daysUntilDue: null,
        overdueDays: 0,
        status: "done_today",
        priority: 4,
        isUrgent: false,
        isDoneForCycle: true,
      };
    }
    return {
      ...base,
      hasSchedule: false,
      nextDueDate: null,
      daysUntilDue: null,
      overdueDays: 0,
      status: "none",
      priority: 5,
      isUrgent: false,
      isDoneForCycle: false,
    };
  }

  if (!lastVisitDate) {
    return {
      ...base,
      intervalDays,
      hasSchedule: true,
      nextDueDate: todayStr,
      daysUntilDue: 0,
      overdueDays: 0,
      status: "first_due",
      priority: 1,
      isUrgent: true,
      isDoneForCycle: false,
    };
  }

  const nextDueDate = addDaysToYmd(lastVisitDate, intervalDays);
  const daysUntilDue = diffCalendarDays(nextDueDate, todayStr);

  if (lastVisitDate >= todayStr) {
    return {
      ...base,
      hasSchedule: true,
      nextDueDate,
      daysUntilDue: Math.max(1, daysUntilDue),
      overdueDays: 0,
      status: "done_today",
      priority: 4,
      isUrgent: false,
      isDoneForCycle: true,
    };
  }
  if (daysUntilDue < 0)
    return { ...base, hasSchedule: true, nextDueDate, daysUntilDue, overdueDays: Math.abs(daysUntilDue), status: "overdue", priority: 0, isUrgent: true, isDoneForCycle: false };
  if (daysUntilDue === 0)
    return { ...base, hasSchedule: true, nextDueDate, daysUntilDue, overdueDays: 0, status: "due_today", priority: 1, isUrgent: true, isDoneForCycle: false };
  if (daysUntilDue === 1)
    return { ...base, hasSchedule: true, nextDueDate, daysUntilDue, overdueDays: 0, status: "due_tomorrow", priority: 2, isUrgent: false, isDoneForCycle: false };
  return { ...base, hasSchedule: true, nextDueDate, daysUntilDue, overdueDays: 0, status: "upcoming", priority: 3, isUrgent: false, isDoneForCycle: true };
}

export function summarizePlantUnitsSchedule(
  plant: Pick<Plant, "plantId" | "maintenanceIntervalDays" | "lastMaintenanceDate" | "status">,
  plantUnits: Pick<PlantUnit, "unitId" | "status">[],
  latestByUnit: Record<string, LatestVisitRecord>,
  todayStr: string = getLocalDateString(),
): MaintenanceScheduleInfo {
  const activeUnits = plantUnits.filter((u) => u.status !== "inactive");
  if (activeUnits.length === 0)
    return evaluateMaintenanceSchedule(plant, null, undefined, todayStr);
  const infos = activeUnits.map((u) =>
    evaluateMaintenanceSchedule(plant, latestByUnit[u.unitId] ?? null, u.unitId, todayStr),
  );
  infos.sort(compareByScheduleUrgency);
  const urgentCount = infos.filter((u) => u.isUrgent).length;
  return {
    ...infos[0],
    unitId: undefined,
    unitsTotal: activeUnits.length,
    unitsDueCount: urgentCount,
  };
}

export function formatScheduleFrequency(
  days: number | null | undefined,
  t: (key: TranslationKey) => string,
): string {
  const n = Math.floor(Number(days ?? 0));
  if (n <= 0) return t("noFixedSchedule");
  if (n === 1) return t("scheduleDaily");
  if (n === 2) return t("scheduleEvery2Days");
  if (n === 3) return t("scheduleEvery3Days");
  if (n === 7) return t("scheduleWeekly");
  return t("everyXDaysLabel").replace("{days}", String(n));
}

export function getScheduleAlertVisual(
  info: MaintenanceScheduleInfo,
  t: (key: TranslationKey) => string,
): { label: string; tone: "danger" | "warning" | "success" | "neutral"; accent: CardAccentName; borderColor: string } {
  if (info.status === "overdue") {
    const label = info.overdueDays === 1 ? t("maintOverdue1Day") : t("maintOverdueByDays").replace("{days}", String(info.overdueDays));
    return { label, tone: "danger", accent: "rose", borderColor: "#EF4444" };
  }
  if (info.status === "due_today" || info.status === "first_due")
    return { label: t(info.status === "first_due" ? "maintFirstVisitDue" : "maintDueToday"), tone: "warning", accent: "amber", borderColor: "#F59E0B" };
  if (info.status === "due_tomorrow")
    return { label: t("maintDueTomorrow"), tone: "neutral", accent: "blue", borderColor: "#38BDF8" };
  if (info.status === "done_today") {
    const label = !info.hasSchedule
      ? t("maintDoneToday")
      : info.intervalDays === 1
        ? t("maintDoneTodayNextTomorrow")
        : t("maintDoneTodayNextInDays").replace("{days}", String(info.intervalDays));
    return { label, tone: "success", accent: "emerald", borderColor: "#10B981" };
  }
  if (info.status === "upcoming" && info.daysUntilDue !== null)
    return { label: t("maintDueInDays").replace("{days}", String(info.daysUntilDue)), tone: "success", accent: "emerald", borderColor: "#10B981" };
  return { label: t("noFixedSchedule"), tone: "neutral", accent: "blue", borderColor: "transparent" };
}

export function compareByScheduleUrgency(
  a: MaintenanceScheduleInfo,
  b: MaintenanceScheduleInfo,
): number {
  if (a.priority !== b.priority) return a.priority - b.priority;
  if (a.daysUntilDue !== null && b.daysUntilDue !== null)
    return a.daysUntilDue - b.daysUntilDue;
  return 0;
}

export function evaluatePlantMaintenanceSchedule(
  plant: Pick<Plant, "plantId" | "maintenanceIntervalDays" | "lastMaintenanceDate" | "status">,
  latestLogDate?: string | null,
  todayStr: string = getLocalDateString(),
): MaintenanceScheduleInfo {
  const latest = latestLogDate
    ? { unitId: "", plantId: plant.plantId, maintenanceDate: latestLogDate, performedByName: "Staff", performedAtMs: 0 }
    : null;
  return evaluateMaintenanceSchedule(plant, latest, undefined, todayStr);
}
