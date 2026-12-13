import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/constants/collections";
import { getTimestampMillis } from "@/services/inventoryService";
import { ActivityLog, LocalUserSession } from "@/types/models";
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from "firebase/firestore";

export async function logAdminActivity(
  actor: LocalUserSession,
  action: string,
  summary: string,
): Promise<void> {
  try {
    await addDoc(collection(db, COLLECTIONS.ACTIVITY_LOGS), {
      action,
      summary,
      performedByUserId: actor.userId,
      performedByName: actor.fullName,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit log
  }
}

export async function getRecentActivityLogs(
  limitCount = 8,
): Promise<ActivityLog[]> {
  try {
    const q = query(
      collection(db, COLLECTIONS.ACTIVITY_LOGS),
      orderBy("createdAt", "desc"),
      limit(limitCount),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({
      ...(d.data() as Omit<ActivityLog, "logId">),
      logId: d.id,
    }));
  } catch {
    // Safe fallback if any legacy document lacks createdAt
    const snap = await getDocs(collection(db, COLLECTIONS.ACTIVITY_LOGS));
    return snap.docs
      .map((d) => ({
        ...(d.data() as Omit<ActivityLog, "logId">),
        logId: d.id,
      }))
      .sort(
        (a, b) =>
          getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt),
      )
      .slice(0, limitCount);
  }
}
