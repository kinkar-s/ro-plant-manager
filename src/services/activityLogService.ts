import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../config/firebase";
import { COLLECTIONS } from "../constants/collections";
import { LocalUserSession } from "../types/models";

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
