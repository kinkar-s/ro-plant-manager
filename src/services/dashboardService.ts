import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/constants/collections";
import { getRecentActivityLogs } from "@/services/activityLogService";
import {
    fetchAndCacheWorkerAssets,
    getAllPlants,
    getCachedWorkerAssets,
    getUnitsByPlant,
} from "@/services/assetService";
import {
    getAllInventoryItems,
    getTimestampMillis,
} from "@/services/inventoryService";
import {
    getAllMaintenanceLogs,
    getMaintenanceLogsByWorker,
    getSharedLatestVisitsByUnit,
} from "@/services/maintenanceService";
import { getAllUsers } from "@/services/userService";
import {
    LocalUserSession,
    MaintenanceLog,
    Plant,
    StockHistoryEntry,
} from "@/types/models";
import { getLocalDateString } from "@/utils/roCalculations";
import {
    buildLatestVisitsByUnit,
    summarizePlantUnitsSchedule,
} from "@/utils/maintenanceSchedule";
import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";

export interface RecentFeedItem {
  id: string;
  kind: "admin" | "visit" | "stock";
  title: string;
  subtitle: string;
  actorName: string;
  timestampMs: number;
  route?: string;
}

export interface DashboardSnapshot {
  // Admin metrics
  activePlants: number;
  activeStaff: number;
  lowStockParts: number;
  todayVisits: number;
  // Store Manager metrics
  totalParts: number;
  outOfStockParts: number;
  todayStockMoves: number;
  // Worker metrics
  assignedPlants: number;
  pendingUnitsToday: number;
  duePlantsCount: number;
  dueTomorrowCount: number;
  // Unified Recent Feed
  recentFeed: RecentFeedItem[];
}

function formatActionLabel(action: string): string {
  return action
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export async function loadDashboardSnapshot(
  session: LocalUserSession,
  pendingOfflineQueue: MaintenanceLog[],
  isOnline: boolean,
): Promise<DashboardSnapshot> {
  const todayStr = getLocalDateString();

  // =========================================================================
  // ADMIN DASHBOARD
  // =========================================================================
  if (session.role === "admin") {
    const [plants, users, items, logs, activities] = await Promise.all([
      getAllPlants(),
      getAllUsers(),
      getAllInventoryItems(),
      getAllMaintenanceLogs(),
      getRecentActivityLogs(8),
    ]);

    const activePlants = plants.filter((p) => p.status === "active").length;
    const unitGroups = await Promise.all(
      plants.map((plant) => getUnitsByPlant(plant.plantId)),
    );
    const units = unitGroups.flat();
    const shared = await getSharedLatestVisitsByUnit(undefined, isOnline);
    const mergedLatestByUnit = buildLatestVisitsByUnit(
      [],
      pendingOfflineQueue,
      shared.latestByUnit,
    );
    const scheduleInfos = plants.map((plant) =>
      summarizePlantUnitsSchedule(
        plant,
        units.filter((unit) => unit.plantId === plant.plantId),
        mergedLatestByUnit,
      ),
    );
    const duePlantsCount = scheduleInfos.filter((info) => info.isUrgent).length;
    const dueTomorrowCount = scheduleInfos.filter(
      (info) => info.status === "due_tomorrow",
    ).length;
    // All active users across Admin, Store Manager, and Worker roles
    const activeStaff = users.filter((u) => u.status === "active").length;
    // Active parts at or below minStockAlert (includes 0-stock items)
    const lowStockParts = items.filter(
      (i) => i.status === "active" && i.currentStock <= i.minStockAlert,
    ).length;

    const mergedLogIds = new Set<string>();
    logs.forEach((l) => {
      if (l.maintenanceDate === todayStr) mergedLogIds.add(l.maintenanceId);
    });
    pendingOfflineQueue.forEach((p) => {
      if (p.maintenanceDate === todayStr) mergedLogIds.add(p.maintenanceId);
    });

    const activityItems: RecentFeedItem[] = activities.map((act) => ({
      id: `act_${act.logId}`,
      kind: "admin",
      title: formatActionLabel(act.action),
      subtitle: act.summary,
      actorName: act.performedByName,
      timestampMs: getTimestampMillis(act.createdAt),
    }));

    const visitItems: RecentFeedItem[] = logs.slice(0, 6).map((log) => ({
      id: `visit_${log.maintenanceId}`,
      kind: "visit",
      title: `${log.visitType} — ${log.plantName}`,
      subtitle: `${log.unitName}${
        log.readings
          ? ` • TDS ${log.readings.rawWaterTds}→${
              log.readings.afterServiceProductTds ??
              log.readings.productWaterTds
            } ppm`
          : ""
      }`,
      actorName: log.performedByName,
      timestampMs: getTimestampMillis(log.performedAt),
      route: `/maintenance/${log.maintenanceId}`,
    }));

    const recentFeed = [...activityItems, ...visitItems]
      .sort((a, b) => b.timestampMs - a.timestampMs)
      .slice(0, 8);

    return {
      activePlants,
      activeStaff,
      lowStockParts,
      todayVisits: mergedLogIds.size,
      totalParts: items.filter((i) => i.status === "active").length,
      outOfStockParts: items.filter(
        (i) => i.status === "active" && i.currentStock === 0,
      ).length,
      todayStockMoves: 0,
      assignedPlants: 0,
      pendingUnitsToday: 0,
      duePlantsCount,
      dueTomorrowCount,
      recentFeed,
    };
  }

  // =========================================================================
  // STORE MANAGER DASHBOARD
  // =========================================================================
  if (session.role === "store_manager") {
    const [items, histSnap] = await Promise.all([
      getAllInventoryItems(),
      getDocs(
        query(
          collection(db, COLLECTIONS.STOCK_HISTORY),
          orderBy("createdAt", "desc"),
          limit(15),
        ),
      ),
    ]);

    const activeItems = items.filter((i) => i.status === "active");
    const lowStockParts = activeItems.filter(
      (i) => i.currentStock <= i.minStockAlert,
    ).length;
    const outOfStockParts = activeItems.filter(
      (i) => i.currentStock === 0,
    ).length;

    const history = histSnap.docs.map((d) => ({
      ...(d.data() as Omit<StockHistoryEntry, "historyId">),
      historyId: d.id,
    }));

    const todayStockMoves = history.filter((h) => {
      const ms = getTimestampMillis(h.createdAt);
      return ms > 0 && getLocalDateString(new Date(ms)) === todayStr;
    }).length;

    const recentFeed: RecentFeedItem[] = history.slice(0, 6).map((h) => ({
      id: `stk_${h.historyId}`,
      kind: "stock",
      title: `${h.type}: ${h.itemName} (${h.quantity})`,
      subtitle: `${h.previousStock} → ${h.newStock}${
        h.plantName ? ` • ${h.plantName}` : ""
      }`,
      actorName: h.performedByName,
      timestampMs: getTimestampMillis(h.createdAt),
      route: `/store/${h.itemId}`,
    }));

    return {
      activePlants: 0,
      activeStaff: 0,
      lowStockParts,
      todayVisits: 0,
      totalParts: activeItems.length,
      outOfStockParts,
      todayStockMoves,
      assignedPlants: 0,
      pendingUnitsToday: 0,
      duePlantsCount: 0,
      dueTomorrowCount: 0,
      recentFeed,
    };
  }

  // =========================================================================
  // WORKER DASHBOARD (Online + Offline Cache Safe)
  // =========================================================================
  let assignedPlantsCount = session.assignedPlantIds.length;
  let totalUnitIds: string[] = [];
  let remoteLogs: MaintenanceLog[] = [];
  let workerPlants: Plant[] = [];
  let workerUnits: import("@/types/models").PlantUnit[] = [];

  if (isOnline) {
    const [cached, logs] = await Promise.all([
      fetchAndCacheWorkerAssets(session.userId),
      getMaintenanceLogsByWorker(session.userId),
    ]);
    assignedPlantsCount = cached.plants.length;
    workerPlants = cached.plants;
    workerUnits = Object.values(cached.unitsByPlantId).flat();
    totalUnitIds = cached.plants.flatMap((p) =>
      (cached.unitsByPlantId[p.plantId] ?? [])
        .filter((u) => u.status !== "inactive")
        .map((u) => u.unitId),
    );
    remoteLogs = logs;
  } else {
    const cached = await getCachedWorkerAssets();
    if (cached) {
      assignedPlantsCount = cached.plants.length;
      workerPlants = cached.plants;
      workerUnits = Object.values(cached.unitsByPlantId).flat();
      totalUnitIds = cached.plants.flatMap((p) =>
        (cached.unitsByPlantId[p.plantId] ?? [])
          .filter((u) => u.status !== "inactive")
          .map((u) => u.unitId),
      );
    }
  }

  const allWorkerLogsMap = new Map<string, MaintenanceLog>();
  remoteLogs.forEach((l) => allWorkerLogsMap.set(l.maintenanceId, l));
  pendingOfflineQueue.forEach((p) => allWorkerLogsMap.set(p.maintenanceId, p));
  const mergedLogs = Array.from(allWorkerLogsMap.values()).sort(
    (a, b) =>
      getTimestampMillis(b.performedAt) - getTimestampMillis(a.performedAt),
  );

  const todayLogs = mergedLogs.filter((l) => l.maintenanceDate === todayStr);
  const loggedUnitIds = new Set(todayLogs.map((l) => l.unitId));
  const pendingUnitsToday = totalUnitIds.filter(
    (id) => !loggedUnitIds.has(id),
  ).length;
  const shared = await getSharedLatestVisitsByUnit(
    workerPlants.map((plant) => plant.plantId),
    isOnline,
  );
  const mergedLatestByUnit = buildLatestVisitsByUnit(
    [],
    pendingOfflineQueue,
    shared.latestByUnit,
  );
  const workerScheduleInfos = workerPlants.map((plant) =>
    summarizePlantUnitsSchedule(
      plant,
      workerUnits.filter((unit) => unit.plantId === plant.plantId),
      mergedLatestByUnit,
    ),
  );
  const duePlantsCount = workerScheduleInfos.filter(
    (info) => info.isUrgent,
  ).length;
  const dueTomorrowCount = workerScheduleInfos.filter(
    (info) => info.status === "due_tomorrow",
  ).length;

  const recentFeed: RecentFeedItem[] = mergedLogs.slice(0, 6).map((log) => ({
    id: `visit_${log.maintenanceId}`,
    kind: "visit",
    title: `${log.plantName} — ${log.unitName}`,
    subtitle: log.visitType,
    actorName: log.performedByName,
    timestampMs: getTimestampMillis(log.performedAt),
    route: `/maintenance/${log.maintenanceId}`,
  }));

  return {
    activePlants: 0,
    activeStaff: 0,
    lowStockParts: 0,
    todayVisits: todayLogs.length,
    totalParts: 0,
    outOfStockParts: 0,
    todayStockMoves: 0,
    assignedPlants: assignedPlantsCount,
    pendingUnitsToday,
    duePlantsCount,
    dueTomorrowCount,
    recentFeed,
  };
}
