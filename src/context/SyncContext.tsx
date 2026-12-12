import { useAuth } from "@/context/AuthContext";
import {
    enqueueOfflineMaintenanceLog,
    getLastSyncedAt,
    getOfflineMaintenanceQueue,
    syncOfflineMaintenanceQueue,
    SyncRunSummary,
} from "@/services/offlineQueueService";
import { MaintenanceLog } from "@/types/models";
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

interface SyncContextValue {
  pendingQueue: MaintenanceLog[];
  pendingCount: number;
  syncing: boolean;
  lastSyncedAt: string | null;
  queueVisitOffline: (visit: MaintenanceLog) => Promise<void>;
  syncNow: () => Promise<SyncRunSummary>;
  refreshQueue: () => Promise<void>;
}

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const { isOnline, session } = useAuth();
  const [pendingQueue, setPendingQueue] = useState<MaintenanceLog[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const syncingRef = useRef(false);

  const refreshQueue = useCallback(async () => {
    const [q, last] = await Promise.all([
      getOfflineMaintenanceQueue(),
      getLastSyncedAt(),
    ]);
    setPendingQueue(q);
    setLastSyncedAt(last);
  }, []);

  useEffect(() => {
    void refreshQueue();
  }, [refreshQueue]);

  const queueVisitOffline = useCallback(async (visit: MaintenanceLog) => {
    const next = await enqueueOfflineMaintenanceLog(visit);
    setPendingQueue(next);
  }, []);

  const syncNow = useCallback(async (): Promise<SyncRunSummary> => {
    if (syncingRef.current) {
      return {
        syncedCount: 0,
        failedCount: pendingQueue.length,
        stockReviewCount: 0,
        remainingQueue: pendingQueue,
      };
    }

    syncingRef.current = true;
    setSyncing(true);
    try {
      const summary = await syncOfflineMaintenanceQueue();
      setPendingQueue(summary.remainingQueue);
      const last = await getLastSyncedAt();
      setLastSyncedAt(last);
      return summary;
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }
  }, [pendingQueue]);

  // Auto-sync whenever internet reconnects and pending items exist
  useEffect(() => {
    if (isOnline && session && pendingQueue.length > 0 && !syncingRef.current) {
      void syncNow();
    }
  }, [isOnline, session, pendingQueue.length, syncNow]);

  const value = useMemo(
    () => ({
      pendingQueue,
      pendingCount: pendingQueue.length,
      syncing,
      lastSyncedAt,
      queueVisitOffline,
      syncNow,
      refreshQueue,
    }),
    [
      pendingQueue,
      syncing,
      lastSyncedAt,
      queueVisitOffline,
      syncNow,
      refreshQueue,
    ],
  );

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}

export function useSync() {
  const ctx = useContext(SyncContext);
  if (!ctx) throw new Error("useSync must be used inside SyncProvider");
  return ctx;
}
