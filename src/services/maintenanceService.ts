import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/constants/collections";
import type { TranslationKey } from "@/constants/i18n";
import { logAdminActivity } from "@/services/activityLogService";
import { getTimestampMillis } from "@/services/inventoryService";
import { buildLatestVisitsByUnit, LatestVisitRecord } from "@/utils/maintenanceSchedule";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  InventoryItem,
  LocalUserSession,
  MaintenanceLog,
  MasterCodeCounters,
  PartUsedLog,
  Plant,
  PlantUnit,
  UnitDevice,
} from "@/types/models";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";

const LATEST_VISITS_CACHE_KEY = "ro_latest_visits_by_unit_v1";

export async function getCachedLatestVisitsByUnit(): Promise<
  Record<string, LatestVisitRecord>
> {
  try {
    const raw = await AsyncStorage.getItem(LATEST_VISITS_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LatestVisitRecord>) : {};
  } catch {
    return {};
  }
}

export async function recordCachedLatestVisit(
  log: Partial<MaintenanceLog>,
): Promise<void> {
  try {
    const cached = await getCachedLatestVisitsByUnit();
    const merged = buildLatestVisitsByUnit([log], [], cached);
    await AsyncStorage.setItem(LATEST_VISITS_CACHE_KEY, JSON.stringify(merged));
  } catch {
    // Cache is an optimization only.
  }
}

export class MaintenanceServiceError extends Error {
  constructor(public readonly translationKey: TranslationKey) {
    super(translationKey);
    this.name = "MaintenanceServiceError";
  }
}

const DEFAULT_COUNTERS: MasterCodeCounters = {
  lastClientSeq: 0,
  lastLocationSeq: 0,
  lastPlantSeq: 0,
  lastUnitSeq: 0,
  lastMaintenanceSeq: 0,
};

export interface SubmitVisitResult {
  savedLog: MaintenanceLog;
  alreadyExisted: boolean;
  hasStockIssue: boolean;
}

/**
 * Atomic transaction saving a unified Maintenance & RO Readings visit:
 * 1. Idempotency check on maintenanceId (safe for offline retry)
 * 2. Generates sequential MAINT001 code
 * 3. Deducts partsUsed[] from inventoryItems + logs USED in stockHistory
 * 4. Updates lastCleanedAt / lastReplacedAt / lastServicedAt on plantUnits.devices[]
 * 5. Flags inactive assets or insufficient offline stock as needs_review (never loses data)
 */
export async function submitMaintenanceVisitOnline(
  draft: MaintenanceLog,
  options: { isOfflineSync?: boolean } = {},
): Promise<SubmitVisitResult> {
  const isOfflineSync = Boolean(options.isOfflineSync);

  const logRef = doc(db, COLLECTIONS.MAINTENANCE_LOGS, draft.maintenanceId);
  const plantRef = doc(db, COLLECTIONS.PLANTS, draft.plantId);
  const unitRef = doc(db, COLLECTIONS.PLANT_UNITS, draft.unitId);
  const counterRef = doc(db, COLLECTIONS.COUNTERS, "masterCodes");

  const uniqueItemIds = Array.from(
    new Set(draft.partsUsed.map((p) => p.itemId)),
  );

  const result = await runTransaction<SubmitVisitResult>(db, async (tx) => {
    // ------------------------------------------------------------------
    // PHASE 1: ALL READS FIRST (Strict Firestore Transaction Rule)
    // ------------------------------------------------------------------
    const existingLogSnap = await tx.get(logRef);
    if (existingLogSnap.exists()) {
      return {
        savedLog: {
          ...(existingLogSnap.data() as Omit<MaintenanceLog, "maintenanceId">),
          maintenanceId: existingLogSnap.id,
        },
        alreadyExisted: true,
        hasStockIssue: false,
      };
    }

    const [plantSnap, unitSnap, counterSnap] = await Promise.all([
      tx.get(plantRef),
      tx.get(unitRef),
      tx.get(counterRef),
    ]);

    const itemSnaps = new Map<
      string,
      {
        ref: ReturnType<typeof doc>;
        data: Omit<InventoryItem, "itemId"> | null;
      }
    >();
    for (const itemId of uniqueItemIds) {
      const ref = doc(db, COLLECTIONS.INVENTORY_ITEMS, itemId);
      const snap = await tx.get(ref);
      itemSnaps.set(itemId, {
        ref,
        data: snap.exists()
          ? (snap.data() as Omit<InventoryItem, "itemId">)
          : null,
      });
    }

    // ------------------------------------------------------------------
    // PHASE 2: COMPUTE STOCK RECONCILIATION, ASSET GUARD & DEVICE AGES
    // ------------------------------------------------------------------
    let needsReview = false;
    let hasStockIssue = false;

    const plantData = plantSnap.exists()
      ? (plantSnap.data() as Omit<Plant, "plantId">)
      : null;
    const unitData = unitSnap.exists()
      ? (unitSnap.data() as Omit<PlantUnit, "unitId">)
      : null;

    if (
      !plantData ||
      plantData.status === "inactive" ||
      !unitData ||
      unitData.status === "inactive"
    ) {
      needsReview = true;
    }

    // Track running stock per item in memory in case same part is listed twice
    const runningStock = new Map<string, number>();
    itemSnaps.forEach((entry, id) => {
      if (entry.data) {
        runningStock.set(id, Number(entry.data.currentStock ?? 0));
      }
    });

    const reconciledParts: PartUsedLog[] = [];
    const pendingHistoryWrites: {
      ref: ReturnType<typeof doc>;
      payload: Record<string, unknown>;
    }[] = [];

    for (const part of draft.partsUsed) {
      const itemEntry = itemSnaps.get(part.itemId);
      const available = runningStock.get(part.itemId);

      if (
        !itemEntry?.data ||
        available === undefined ||
        available < part.quantity
      ) {
        if (!isOfflineSync) {
          throw new MaintenanceServiceError("errVisitInsufficientStock");
        }
        // Offline reconciliation: never lose visit, never force negative stock
        hasStockIssue = true;
        needsReview = true;
        reconciledParts.push({
          ...part,
          stockHistoryId: null,
          stockSyncFlag: "insufficient_stock_review",
        });
      } else {
        const nextStock = available - part.quantity;
        runningStock.set(part.itemId, nextStock);

        const histRef = doc(collection(db, COLLECTIONS.STOCK_HISTORY));
        pendingHistoryWrites.push({
          ref: histRef,
          payload: {
            itemId: part.itemId,
            itemName: itemEntry.data.itemName,
            type: "USED",
            quantity: part.quantity,
            previousStock: available,
            newStock: nextStock,
            plantId: draft.plantId,
            plantName: draft.plantName,
            unitId: draft.unitId,
            unitName: draft.unitName,
            ...(part.deviceId
              ? { deviceId: part.deviceId, deviceLabel: part.deviceLabel ?? "" }
              : {}),
            remarks: `Used during ${draft.visitType}`,
            performedByUserId: draft.performedByUserId,
            performedByName: draft.performedByName,
            performedByRole: draft.performedByRole,
            createdAt: serverTimestamp(),
          },
        });

        reconciledParts.push({
          ...part,
          stockHistoryId: histRef.id,
          stockSyncFlag: "deducted",
        });
      }
    }

    // Sequential code (MAINT001)
    const currentCounters: MasterCodeCounters = counterSnap.exists()
      ? {
          ...DEFAULT_COUNTERS,
          ...(counterSnap.data() as Partial<MasterCodeCounters>),
        }
      : { ...DEFAULT_COUNTERS };
    const nextMaintSeq = (currentCounters.lastMaintenanceSeq ?? 0) + 1;
    const maintenanceCode = `MAINT${String(nextMaintSeq).padStart(3, "0")}`;

    // Device age timestamp updates (Timestamp.now() is safe inside Firestore arrays)
    const nowTs = Timestamp.now();
    let updatedDevices: UnitDevice[] | null = null;
    if (unitData && draft.deviceActions.length > 0) {
      const actionMap = new Map<string, string[]>();
      draft.deviceActions.forEach((act) => {
        const list = actionMap.get(act.deviceId) ?? [];
        list.push(act.actionTaken);
        actionMap.set(act.deviceId, list);
      });

      updatedDevices = (unitData.devices ?? []).map((dev) => {
        const actions = actionMap.get(dev.deviceId);
        if (!actions) return dev;
        const patch: Partial<UnitDevice> = { lastServicedAt: nowTs };
        if (
          actions.includes("cleaned") ||
          actions.includes("backwashed") ||
          actions.includes("flush") ||
          actions.includes("chemical_wash")
        ) {
          patch.lastCleanedAt = nowTs;
        }
        if (actions.includes("replaced") || actions.includes("media_replace")) {
          patch.lastReplacedAt = nowTs;
        }
        return { ...dev, ...patch };
      });
    }

    const finalSyncStatus = needsReview ? "needs_review" : "synced";
    const finalLogPayload = {
      ...draft,
      maintenanceCode,
      partsUsed: reconciledParts,
      syncStatus: finalSyncStatus,
      performedAt:
        typeof draft.performedAt === "string"
          ? Timestamp.fromDate(new Date(draft.performedAt))
          : draft.performedAt,
      createdAt: serverTimestamp(),
    };

    // ------------------------------------------------------------------
    // PHASE 3: ALL WRITES
    // ------------------------------------------------------------------
    tx.set(
      counterRef,
      { ...currentCounters, lastMaintenanceSeq: nextMaintSeq },
      { merge: true },
    );

    itemSnaps.forEach((entry, itemId) => {
      if (!entry.data) return;
      const updatedCount = runningStock.get(itemId);
      if (
        updatedCount !== undefined &&
        updatedCount !== Number(entry.data.currentStock ?? 0)
      ) {
        tx.update(entry.ref, {
          currentStock: updatedCount,
          updatedBy: draft.performedByUserId,
          updatedAt: serverTimestamp(),
        });
      }
    });

    pendingHistoryWrites.forEach(({ ref, payload }) => {
      tx.set(ref, payload);
    });

    if (updatedDevices) {
      tx.update(unitRef, {
        devices: updatedDevices,
        updatedBy: draft.performedByUserId,
        updatedAt: serverTimestamp(),
      });
    }

    tx.set(logRef, finalLogPayload);

    return {
      savedLog: {
        ...draft,
        maintenanceCode,
        partsUsed: reconciledParts,
        syncStatus: finalSyncStatus,
        createdAt: new Date().toISOString(),
      },
      alreadyExisted: false,
      hasStockIssue,
    };
  });

  if (!result.alreadyExisted) {
    void recordCachedLatestVisit(result.savedLog);
    await touchPlantLastMaintenanceDate(
      result.savedLog.plantId,
      result.savedLog.maintenanceDate,
    );
  }

  return result;
}

// ============================================================================
// QUERIES (Client-sorted — zero composite index blockers)
// ============================================================================
export async function getAllMaintenanceLogs(): Promise<MaintenanceLog[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.MAINTENANCE_LOGS));
  return snap.docs
    .map((d) => ({
      ...(d.data() as Omit<MaintenanceLog, "maintenanceId">),
      maintenanceId: d.id,
    }))
    .sort(
      (a, b) =>
        getTimestampMillis(b.performedAt) - getTimestampMillis(a.performedAt),
    );
}

export async function getSharedLatestVisitsByUnit(
  plantIds?: string[],
  isOnline = true,
): Promise<{
  logs: MaintenanceLog[];
  latestByUnit: Record<string, LatestVisitRecord>;
}> {
  const cached = await getCachedLatestVisitsByUnit();
  if (!isOnline) return { logs: [], latestByUnit: cached };

  try {
    const allLogs: MaintenanceLog[] = [];

    if (plantIds) {
      if (plantIds.length === 0)
        return { logs: [], latestByUnit: {} };
      for (let i = 0; i < plantIds.length; i += 30) {
        const chunk = plantIds.slice(i, i + 30);
        const snap = await getDocs(
          query(
            collection(db, COLLECTIONS.MAINTENANCE_LOGS),
            where("plantId", "in", chunk),
          ),
        );
        snap.docs.forEach((d) => {
          allLogs.push({
            ...(d.data() as Omit<MaintenanceLog, "maintenanceId">),
            maintenanceId: d.id,
          });
        });
      }

      const freshForPlants = buildLatestVisitsByUnit(allLogs, [], {});
      const plantIdSet = new Set(plantIds);
      const nextCache: Record<string, LatestVisitRecord> = {};
      Object.entries(cached).forEach(([unitId, record]) => {
        if (!plantIdSet.has(record.plantId)) nextCache[unitId] = record;
      });
      Object.assign(nextCache, freshForPlants);
      await AsyncStorage.setItem(
        LATEST_VISITS_CACHE_KEY,
        JSON.stringify(nextCache),
      );
      return { logs: allLogs, latestByUnit: freshForPlants };
    }

    const snap = await getDocs(
      query(
        collection(db, COLLECTIONS.MAINTENANCE_LOGS),
        orderBy("maintenanceDate", "desc"),
        limit(500),
      ),
    );
    snap.docs.forEach((d) => {
      allLogs.push({
        ...(d.data() as Omit<MaintenanceLog, "maintenanceId">),
        maintenanceId: d.id,
      });
    });
    const latestByUnit = buildLatestVisitsByUnit(allLogs, [], {});
    await AsyncStorage.setItem(
      LATEST_VISITS_CACHE_KEY,
      JSON.stringify(latestByUnit),
    );
    return { logs: allLogs, latestByUnit };
  } catch (err) {
    if (__DEV__) console.warn("Shared maintenance status fallback:", err);
    return { logs: [], latestByUnit: cached };
  }
}

export async function getMaintenanceLogsByWorker(
  workerUserId: string,
): Promise<MaintenanceLog[]> {
  const q = query(
    collection(db, COLLECTIONS.MAINTENANCE_LOGS),
    where("performedByUserId", "==", workerUserId),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({
      ...(d.data() as Omit<MaintenanceLog, "maintenanceId">),
      maintenanceId: d.id,
    }))
    .sort(
      (a, b) =>
        getTimestampMillis(b.performedAt) - getTimestampMillis(a.performedAt),
    );
}

export async function getMaintenanceLogsByUnit(
  unitId: string,
): Promise<MaintenanceLog[]> {
  const q = query(
    collection(db, COLLECTIONS.MAINTENANCE_LOGS),
    where("unitId", "==", unitId),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({
      ...(d.data() as Omit<MaintenanceLog, "maintenanceId">),
      maintenanceId: d.id,
    }))
    .sort(
      (a, b) =>
        getTimestampMillis(b.performedAt) - getTimestampMillis(a.performedAt),
    );
}

export async function getMaintenanceLogById(
  maintenanceId: string,
): Promise<MaintenanceLog | null> {
  const snap = await getDoc(
    doc(db, COLLECTIONS.MAINTENANCE_LOGS, maintenanceId),
  );
  if (!snap.exists()) return null;
  return {
    ...(snap.data() as Omit<MaintenanceLog, "maintenanceId">),
    maintenanceId: snap.id,
  };
}

// ============================================================================
// ADMIN REVIEW & AD-HOC EXPENSE SETTLEMENT
// ============================================================================
export async function updateMaintenanceReview(
  maintenanceId: string,
  reviewStatus: "reviewed" | "correction_required",
  reviewNote: string,
  actor: LocalUserSession,
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.MAINTENANCE_LOGS, maintenanceId), {
    reviewStatus,
    reviewNote: reviewNote.trim(),
    reviewedByUserId: actor.userId,
    reviewedByName: actor.fullName,
    reviewedAt: serverTimestamp(),
  });

  await logAdminActivity(
    actor,
    "MAINTENANCE_REVIEWED",
    `Marked visit ${maintenanceId} as ${reviewStatus}`,
  );
}

export async function toggleExpensePaidStatus(
  maintenanceId: string,
  paid: boolean,
  actor: LocalUserSession,
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.MAINTENANCE_LOGS, maintenanceId), {
    expensePaidToWorker: paid,
    expensePaidAt: paid ? serverTimestamp() : null,
  });

  await logAdminActivity(
    actor,
    "EXPENSE_SETTLEMENT",
    `Marked ad-hoc expense on ${maintenanceId} as ${paid ? "paid" : "unpaid"}`,
  );
}

async function touchPlantLastMaintenanceDate(
  plantId: string,
  maintenanceDate: string,
): Promise<void> {
  try {
    const plantRef = doc(db, COLLECTIONS.PLANTS, plantId);
    const snap = await getDoc(plantRef);
    if (!snap.exists()) return;
    const current = (snap.data() as { lastMaintenanceDate?: string | null })
      .lastMaintenanceDate;
    if (!current || maintenanceDate >= current) {
      await updateDoc(plantRef, {
        lastMaintenanceDate: maintenanceDate,
      });
    }
  } catch {
    // Non-blocking: schedule utility still falls back to maintenanceLogs
  }
}
