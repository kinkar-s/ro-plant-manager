import {
    addDoc,
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    query,
    serverTimestamp,
    updateDoc,
    where,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { COLLECTIONS } from "../constants/collections";
import { TranslationKey } from "../constants/i18n";
import {
    LocalUserSession,
    RecordStatus,
    User,
    UserRole,
} from "../types/models";
import { logAdminActivity } from "./activityLogService";

export class UserServiceError extends Error {
  translationKey: TranslationKey;
  constructor(translationKey: TranslationKey) {
    super(translationKey);
    this.translationKey = translationKey;
  }
}

export function generateRandomPin(): string {
  return String(Math.floor(Math.random() * 10000)).padStart(4, "0");
}

export async function getAllUsers(): Promise<User[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.USERS));
  const list = snap.docs.map((d) => ({
    ...(d.data() as Omit<User, "userId">),
    userId: d.id,
  }));
  return list.sort((a, b) => a.fullName.localeCompare(b.fullName));
}

export async function getUserById(userId: string): Promise<User | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.USERS, userId));
  if (!snap.exists()) return null;
  return { ...(snap.data() as Omit<User, "userId">), userId: snap.id };
}

async function ensureMobileUnique(
  mobileNumber: string,
  excludeUserId?: string,
) {
  const q = query(
    collection(db, COLLECTIONS.USERS),
    where("mobileNumber", "==", mobileNumber),
  );
  const snap = await getDocs(q);
  const conflict = snap.docs.find((d) => d.id !== excludeUserId);
  if (conflict) {
    throw new UserServiceError("errMobileExists");
  }
}

export interface CreateUserInput {
  fullName: string;
  mobileNumber: string;
  pin: string;
  role: UserRole;
  employeeCode?: string;
  status: RecordStatus;
  assignedPlantIds?: string[];
}

export async function createUser(
  input: CreateUserInput,
  actor: LocalUserSession,
): Promise<User> {
  const fullName = input.fullName.trim();
  const mobileNumber = input.mobileNumber.replace(/\D/g, "").trim();
  const pin = input.pin.trim();

  if (!fullName) throw new UserServiceError("errNameRequired");
  if (mobileNumber.length !== 10)
    throw new UserServiceError("errInvalidMobile");
  if (!/^\d{4}$/.test(pin)) throw new UserServiceError("errInvalidPin");

  await ensureMobileUnique(mobileNumber);

  const payload = {
    fullName,
    mobileNumber,
    pin,
    role: input.role,
    status: input.status,
    employeeCode: input.employeeCode?.trim() || "",
    assignedPlantIds:
      input.role === "worker" ? (input.assignedPlantIds ?? []) : [],
    completedTrainingDeviceIds: [],
    lastLoginAt: null,
    createdBy: actor.userId,
    createdAt: serverTimestamp(),
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  };

  const ref = await addDoc(collection(db, COLLECTIONS.USERS), payload);
  await logAdminActivity(
    actor,
    "USER_CREATED",
    `Created ${input.role} account for ${fullName} (${mobileNumber})`,
  );

  return {
    ...payload,
    userId: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export interface UpdateUserInput {
  fullName: string;
  mobileNumber: string;
  role: UserRole;
  employeeCode?: string;
  status: RecordStatus;
  assignedPlantIds?: string[];
}

export async function updateUser(
  userId: string,
  input: UpdateUserInput,
  actor: LocalUserSession,
  allUsers: User[],
): Promise<void> {
  const fullName = input.fullName.trim();
  const mobileNumber = input.mobileNumber.replace(/\D/g, "").trim();

  if (!fullName) throw new UserServiceError("errNameRequired");
  if (mobileNumber.length !== 10)
    throw new UserServiceError("errInvalidMobile");

  // Guard: prevent self-deactivation or removing the last active Admin
  const existing = allUsers.find((u) => u.userId === userId);
  if (existing) {
    const losingAdminStatus =
      existing.role === "admin" &&
      existing.status === "active" &&
      (input.role !== "admin" || input.status !== "active");

    if (userId === actor.userId && input.status !== "active") {
      throw new UserServiceError("errSelfAction");
    }
    if (losingAdminStatus) {
      const otherActiveAdmins = allUsers.filter(
        (u) =>
          u.userId !== userId && u.role === "admin" && u.status === "active",
      );
      if (otherActiveAdmins.length === 0) {
        throw new UserServiceError("errLastAdmin");
      }
    }
  }

  await ensureMobileUnique(mobileNumber, userId);

  // PIN is intentionally excluded on Edit to prevent accidental overwrites
  await updateDoc(doc(db, COLLECTIONS.USERS, userId), {
    fullName,
    mobileNumber,
    role: input.role,
    status: input.status,
    employeeCode: input.employeeCode?.trim() || "",
    assignedPlantIds:
      input.role === "worker"
        ? (input.assignedPlantIds ?? existing?.assignedPlantIds ?? [])
        : [],
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  });

  await logAdminActivity(
    actor,
    "USER_UPDATED",
    `Updated ${fullName} (${input.role}, ${input.status})`,
  );
}

export async function resetUserPin(
  targetUser: User,
  newPin: string,
  actor: LocalUserSession,
): Promise<void> {
  const pin = newPin.trim();
  if (!/^\d{4}$/.test(pin)) throw new UserServiceError("errInvalidPin");

  await updateDoc(doc(db, COLLECTIONS.USERS, targetUser.userId), {
    pin,
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  });

  // Never log the PIN value in activityLogs
  await logAdminActivity(
    actor,
    "PIN_RESET",
    `Reset 4-digit PIN for ${targetUser.fullName} (${targetUser.mobileNumber})`,
  );
}

export async function toggleUserStatus(
  targetUser: User,
  actor: LocalUserSession,
  allUsers: User[],
): Promise<RecordStatus> {
  const nextStatus: RecordStatus =
    targetUser.status === "active" ? "inactive" : "active";

  if (nextStatus === "inactive") {
    if (targetUser.userId === actor.userId) {
      throw new UserServiceError("errSelfAction");
    }
    if (targetUser.role === "admin") {
      const otherActiveAdmins = allUsers.filter(
        (u) =>
          u.userId !== targetUser.userId &&
          u.role === "admin" &&
          u.status === "active",
      );
      if (otherActiveAdmins.length === 0) {
        throw new UserServiceError("errLastAdmin");
      }
    }
  }

  await updateDoc(doc(db, COLLECTIONS.USERS, targetUser.userId), {
    status: nextStatus,
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  });

  await logAdminActivity(
    actor,
    "USER_STATUS_CHANGED",
    `Marked ${targetUser.fullName} as ${nextStatus}`,
  );
  return nextStatus;
}

export async function deleteUserAccount(
  targetUser: User,
  actor: LocalUserSession,
  allUsers: User[],
): Promise<void> {
  if (targetUser.userId === actor.userId) {
    throw new UserServiceError("errSelfAction");
  }
  if (targetUser.role === "admin") {
    const otherActiveAdmins = allUsers.filter(
      (u) =>
        u.userId !== targetUser.userId &&
        u.role === "admin" &&
        u.status === "active",
    );
    if (otherActiveAdmins.length === 0) {
      throw new UserServiceError("errLastAdmin");
    }
  }

  await deleteDoc(doc(db, COLLECTIONS.USERS, targetUser.userId));
  await logAdminActivity(
    actor,
    "USER_DELETED",
    `Deleted user ${targetUser.fullName} (${targetUser.mobileNumber})`,
  );
}
