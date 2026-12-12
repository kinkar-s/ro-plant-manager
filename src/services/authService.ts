import {
    collection,
    doc,
    getDoc,
    getDocs,
    limit,
    query,
    serverTimestamp,
    updateDoc,
    where,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { COLLECTIONS } from "../constants/collections";
import type { TranslationKey } from "../constants/i18n";
import { LocalUserSession, User } from "../types/models";

export class AuthError extends Error {
  constructor(public readonly translationKey: TranslationKey) {
    super(translationKey);
    this.name = "AuthError";
  }
}

export async function loginWithMobileAndPin(
  rawMobile: string,
  rawPin: string,
): Promise<LocalUserSession> {
  const mobileNumber = rawMobile.replace(/\D/g, "").trim();
  const pin = rawPin.trim();

  if (mobileNumber.length !== 10) {
    throw new AuthError("errInvalidMobile");
  }
  if (!/^\d{4}$/.test(pin)) {
    throw new AuthError("errInvalidPin");
  }

  const q = query(
    collection(db, COLLECTIONS.USERS),
    where("mobileNumber", "==", mobileNumber),
    limit(1),
  );
  const snap = await getDocs(q);

  if (snap.empty) {
    throw new AuthError("errInvalidCredentials");
  }

  const userDoc = snap.docs[0];
  const data = userDoc.data() as Omit<User, "userId">;

  if (data.status !== "active") {
    throw new AuthError("errAccountInactive");
  }
  if (String(data.pin) !== pin) {
    throw new AuthError("errInvalidCredentials");
  }

  // Update lastLoginAt in the background (non-blocking)
  void updateDoc(doc(db, COLLECTIONS.USERS, userDoc.id), {
    lastLoginAt: serverTimestamp(),
  }).catch(() => {});

  return {
    userId: userDoc.id,
    fullName: data.fullName,
    mobileNumber: data.mobileNumber,
    role: data.role,
    assignedPlantIds: data.assignedPlantIds ?? [],
  };
}

export async function verifyActiveUserOnline(
  userId: string,
): Promise<LocalUserSession | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.USERS, userId));
  if (!snap.exists()) return null;

  const data = snap.data() as Omit<User, "userId">;
  if (data.status !== "active") return null;

  return {
    userId: snap.id,
    fullName: data.fullName,
    mobileNumber: data.mobileNumber,
    role: data.role,
    assignedPlantIds: data.assignedPlantIds ?? [],
  };
}
