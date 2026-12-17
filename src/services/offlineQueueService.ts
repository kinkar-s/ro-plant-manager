import {
  recordCachedLatestVisit,
  submitMaintenanceVisitOnline,
} from "@/services/maintenanceService";
import { MaintenanceLog } from "@/types/models";
import AsyncStorage from "@react-native-async-storage/async-storage";

const OFFLINE_VISITS_QUEUE_KEY = "ro_offline_maintenance_queue_v1";
const LAST_SYNCED_AT_KEY = "ro_offline_last_synced_at_v1";

export async function getOfflineMaintenanceQueue(): Promise<MaintenanceLog[]> {
  try {
    const raw = await AsyncStorage.getItem(OFFLINE_VISITS_QUEUE_KEY);
    return raw ? (JSON.parse(raw) as MaintenanceLog[]) : [];
  } catch {
    return [];
  }
}

export async function enqueueOfflineMaintenanceLog(
  visit: MaintenanceLog,
): Promise<MaintenanceLog[]> {
  const queue = await getOfflineMaintenanceQueue();
  const deduped = queue.filter((v) => v.maintenanceId !== visit.maintenanceId);
  const next: MaintenanceLog[] = [
    { ...visit, syncStatus: "pending_sync" },
    ...deduped,
  ];
  await AsyncStorage.setItem(OFFLINE_VISITS_QUEUE_KEY, JSON.stringify(next));
  return next;
}

export async function getLastSyncedAt(): Promise<string | null> {
  return AsyncStorage.getItem(LAST_SYNCED_AT_KEY);
}

export interface SyncRunSummary {
  syncedCount: number;
  failedCount: number;
  stockReviewCount: number;
  remainingQueue: MaintenanceLog[];
}

export async function syncOfflineMaintenanceQueue(): Promise<SyncRunSummary> {
  const queue = await getOfflineMaintenanceQueue();
  if (queue.length === 0) {
    return {
      syncedCount: 0,
      failedCount: 0,
      stockReviewCount: 0,
      remainingQueue: [],
    };
  }

  let syncedCount = 0;
  let stockReviewCount = 0;
  const remaining: MaintenanceLog[] = [];

  // Process oldest first (FIFO) so stock balances reconcile chronologically
  const ordered = queue.slice().reverse();

  for (const item of ordered) {
    try {
      const res = await submitMaintenanceVisitOnline(item, {
        isOfflineSync: true,
      });
      await recordCachedLatestVisit(res.savedLog);
      syncedCount += 1;
      if (res.hasStockIssue) stockReviewCount += 1;
    } catch {
      remaining.unshift(item);
    }
  }

  await AsyncStorage.setItem(
    OFFLINE_VISITS_QUEUE_KEY,
    JSON.stringify(remaining),
  );
  if (syncedCount > 0) {
    await AsyncStorage.setItem(LAST_SYNCED_AT_KEY, new Date().toISOString());
  }

  return {
    syncedCount,
    failedCount: remaining.length,
    stockReviewCount,
    remainingQueue: remaining,
  };
}
