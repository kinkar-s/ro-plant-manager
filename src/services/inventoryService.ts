import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/constants/collections";
import type { TranslationKey } from "@/constants/i18n";
import seedPartsJson from "@/constants/seedInventoryParts.json";
import { logAdminActivity } from "@/services/activityLogService";
import {
  DeviceCategory,
  InventoryItem,
  InventoryUnit,
  LocalUserSession,
  PlantScope,
  PlantType,
  RecordStatus,
  StockHistoryEntry,
  StockMovementType,
} from "@/types/models";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { ImageProcessError, prepareSmallImageDataUri } from "./imageService";

const INVENTORY_CACHE_KEY = "ro_active_inventory_cache_v1";

export const DEFAULT_INVENTORY_CATEGORIES = [
  "Filter",
  "Membrane",
  "Chemical",
  "Pump & Valve",
  "Electrical",
  "Other",
] as const;

export const INVENTORY_UNITS: InventoryUnit[] = [
  "Pcs",
  "Liters",
  "Kg",
  "Sets",
  "Meters",
  "Boxes",
];

export class InventoryServiceError extends Error {
  constructor(public readonly translationKey: TranslationKey) {
    super(translationKey);
    this.name = "InventoryServiceError";
  }
}

export function getTimestampMillis(
  value: Timestamp | string | undefined,
): number {
  if (!value) return 0;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value.toMillis === "function") {
    return value.toMillis();
  }
  return 0;
}

// ============================================================================
// INVENTORY ITEMS (Dynamic Store Parts)
// ============================================================================
export async function getAllInventoryItems(): Promise<InventoryItem[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.INVENTORY_ITEMS));
  return snap.docs
    .map((d) => ({
      ...(d.data() as Omit<InventoryItem, "itemId">),
      itemId: d.id,
    }))
    .sort((a, b) => a.itemName.localeCompare(b.itemName));
}

type SeedInventoryPart = Omit<
  InventoryItem,
  "itemId" | "createdBy" | "createdAt" | "updatedBy" | "updatedAt"
>;

const seedParts = seedPartsJson as SeedInventoryPart[];

export async function seedDefaultStoreParts(
  actor: LocalUserSession,
): Promise<number> {
  if (actor.role !== "admin") {
    throw new Error("Only an administrator can seed default store parts.");
  }

  const existing = await getAllInventoryItems();
  const existingNames = new Set(
    existing.map((item) => item.itemName.trim().toLowerCase()),
  );
  const toInsert = seedParts.filter(
    (part) => !existingNames.has(part.itemName.trim().toLowerCase()),
  );

  if (toInsert.length === 0) return 0;

  const batch = writeBatch(db);
  for (const part of toInsert) {
    const ref = doc(collection(db, COLLECTIONS.INVENTORY_ITEMS));
    batch.set(ref, {
      ...part,
      createdBy: actor.userId,
      createdAt: serverTimestamp(),
      updatedBy: actor.userId,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  return toInsert.length;
}

export async function getInventoryItemById(
  itemId: string,
): Promise<InventoryItem | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.INVENTORY_ITEMS, itemId));
  if (!snap.exists()) return null;
  return {
    ...(snap.data() as Omit<InventoryItem, "itemId">),
    itemId: snap.id,
  };
}

export interface InventoryItemFormInput {
  itemName: string;
  category?: string;
  unit: InventoryUnit;
  minStockAlert: number;
  plantScope: PlantScope;
  isUnitDevice: boolean;
  deviceCategory?: DeviceCategory;
  subType?: string;
  brandAndModel?: string;
  technicalSpecs?: string;
  consumableName?: string;
  workerPurposeNote?: string;
  notes?: string;
  status: RecordStatus;
  localImageUri?: string | null;
  removeExistingImage?: boolean;
  existingImageUrl?: string | null;
  bundledAssetPath?: string | null;
}

async function resolveCompressedImage(
  localImageUri?: string | null,
): Promise<string | null> {
  if (!localImageUri) return null;
  try {
    return await prepareSmallImageDataUri(localImageUri);
  } catch (err) {
    if (err instanceof ImageProcessError && err.code === "too_large") {
      throw new InventoryServiceError("errImageTooLarge");
    }
    throw new InventoryServiceError("errImageProcess");
  }
}

export async function createInventoryItem(
  input: InventoryItemFormInput,
  actor: LocalUserSession,
): Promise<InventoryItem> {
  const itemName = input.itemName.trim();
  if (!itemName) throw new InventoryServiceError("errRequiredField");

  const imageUrl = input.bundledAssetPath
    ? input.bundledAssetPath
    : await resolveCompressedImage(input.localImageUri);

  const payload = {
    itemName,
    category: input.category?.trim() || "Other",
    unit: input.unit,
    currentStock: 0,
    minStockAlert: Math.max(0, Number(input.minStockAlert) || 0),
    imageUrl,
    notes: input.notes?.trim() || "",
    status: input.status,
    createdBy: actor.userId,
    createdAt: serverTimestamp(),
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
    plantScope: input.plantScope ?? "Commercial",
    isUnitDevice: Boolean(input.isUnitDevice),
    deviceCategory: input.isUnitDevice
      ? (input.deviceCategory ?? "custom")
      : "custom",
    subType: input.subType?.trim() || "",
    brandAndModel: input.brandAndModel?.trim() || "",
    technicalSpecs: input.technicalSpecs?.trim() || "",
    consumableName: input.consumableName?.trim() || "",
    workerPurposeNote: input.workerPurposeNote?.trim() || "",
  };

  const ref = await addDoc(
    collection(db, COLLECTIONS.INVENTORY_ITEMS),
    payload,
  );
  await logAdminActivity(
    actor,
    "PART_CREATED",
    `Created store part "${itemName}" (${input.unit})`,
  );

  return {
    ...payload,
    itemId: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function updateInventoryItem(
  itemId: string,
  input: InventoryItemFormInput,
  actor: LocalUserSession,
): Promise<void> {
  const itemName = input.itemName.trim();
  if (!itemName) throw new InventoryServiceError("errRequiredField");

  let nextImageUrl = input.existingImageUrl ?? null;

  if (input.bundledAssetPath) {
    nextImageUrl = input.bundledAssetPath;
  } else if (input.localImageUri) {
    nextImageUrl = await resolveCompressedImage(input.localImageUri);
  } else if (input.removeExistingImage) {
    nextImageUrl = null;
  }

  await updateDoc(doc(db, COLLECTIONS.INVENTORY_ITEMS, itemId), {
    itemName,
    category: input.category?.trim() || "Other",
    unit: input.unit,
    minStockAlert: Math.max(0, Number(input.minStockAlert) || 0),
    imageUrl: nextImageUrl,
    notes: input.notes?.trim() || "",
    status: input.status,
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
    plantScope: input.plantScope ?? "Commercial",
    isUnitDevice: Boolean(input.isUnitDevice),
    deviceCategory: input.isUnitDevice
      ? (input.deviceCategory ?? "custom")
      : "custom",
    subType: input.subType?.trim() || "",
    brandAndModel: input.brandAndModel?.trim() || "",
    technicalSpecs: input.technicalSpecs?.trim() || "",
    consumableName: input.consumableName?.trim() || "",
    workerPurposeNote: input.workerPurposeNote?.trim() || "",
  });

  await logAdminActivity(
    actor,
    "PART_UPDATED",
    `Updated store part "${itemName}" (${input.status})`,
  );
}
// ============================================================================
// ATOMIC STOCK MOVEMENTS (runTransaction -> inventoryItems + stockHistory)
// ============================================================================
export interface StockMovementInput {
  itemId: string;
  type: Exclude<StockMovementType, "USED">;
  quantity?: number; // Required for IN, OUT, DAMAGED
  newActualStock?: number; // Required for ADJUST
  plantId?: string;
  plantName?: string;
  remarks?: string;
}

export async function recordManualStockMovement(
  input: StockMovementInput,
  actor: LocalUserSession,
): Promise<{
  previousStock: number;
  newStock: number;
  entry: StockHistoryEntry;
}> {
  const itemRef = doc(db, COLLECTIONS.INVENTORY_ITEMS, input.itemId);
  const historyRef = doc(collection(db, COLLECTIONS.STOCK_HISTORY));

  const txResult = await runTransaction(db, async (tx) => {
    const itemSnap = await tx.get(itemRef);
    if (!itemSnap.exists()) {
      throw new InventoryServiceError("errPartNotFound");
    }

    const item = itemSnap.data() as Omit<InventoryItem, "itemId">;
    const previousStock = Number(item.currentStock ?? 0);
    let newStock = previousStock;
    let movedQuantity = 0;

    if (input.type === "ADJUST") {
      const target = Number(input.newActualStock);
      if (!Number.isFinite(target) || target < 0) {
        throw new InventoryServiceError("errInsufficientStock");
      }
      if (target === previousStock) {
        throw new InventoryServiceError("errNoStockChange");
      }
      newStock = target;
      movedQuantity = Math.abs(target - previousStock);
    } else {
      const qty = Number(input.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        throw new InventoryServiceError("errInvalidQuantity");
      }
      movedQuantity = qty;
      newStock =
        input.type === "IN" ? previousStock + qty : previousStock - qty;

      if (newStock < 0) {
        throw new InventoryServiceError("errInsufficientStock");
      }
    }

    tx.update(itemRef, {
      currentStock: newStock,
      updatedBy: actor.userId,
      updatedAt: serverTimestamp(),
    });

    const historyPayload = {
      itemId: input.itemId,
      itemName: item.itemName,
      type: input.type,
      quantity: movedQuantity,
      previousStock,
      newStock,
      ...(input.plantId
        ? { plantId: input.plantId, plantName: input.plantName ?? "" }
        : {}),
      remarks: input.remarks?.trim() || "",
      performedByUserId: actor.userId,
      performedByName: actor.fullName,
      performedByRole: actor.role,
      createdAt: serverTimestamp(),
    };

    tx.set(historyRef, historyPayload);

    return {
      previousStock,
      newStock,
      entry: {
        ...historyPayload,
        historyId: historyRef.id,
        createdAt: new Date().toISOString(),
      } as StockHistoryEntry,
    };
  });

  return txResult;
}

export async function getStockHistoryByItem(
  itemId: string,
): Promise<StockHistoryEntry[]> {
  const q = query(
    collection(db, COLLECTIONS.STOCK_HISTORY),
    where("itemId", "==", itemId),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({
      ...(d.data() as Omit<StockHistoryEntry, "historyId">),
      historyId: d.id,
    }))
    .sort(
      (a, b) =>
        getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt),
    );
}

// ============================================================================
// OFFLINE ACTIVE INVENTORY CACHE (Used by Module 4 Maintenance offline picker)
// ============================================================================
export async function fetchAndCacheActiveInventory(): Promise<InventoryItem[]> {
  const all = await getAllInventoryItems();
  const active = all.filter((item) => item.status === "active");
  await AsyncStorage.setItem(INVENTORY_CACHE_KEY, JSON.stringify(active));
  return active;
}

export async function getCachedActiveInventory(): Promise<InventoryItem[]> {
  const raw = await AsyncStorage.getItem(INVENTORY_CACHE_KEY);
  return raw ? (JSON.parse(raw) as InventoryItem[]) : [];
}
/**
 * Returns active Store items marked as RO Unit Devices matching the plant's scope:
 * - "Domestic RO" plants -> Domestic + Both
 * - All other plant types (Commercial/Industrial/Institutional/etc.) -> Commercial + Both
 */
export async function getStoreDevicesForPlantType(
  plantType?: PlantType | string,
): Promise<InventoryItem[]> {
  const all = await getAllInventoryItems();
  const isDomestic = plantType === "Domestic RO";

  return all.filter((item) => {
    if (item.status !== "active") return false;
    if (!item.isUnitDevice) return false;
    const scope: PlantScope = item.plantScope ?? "Commercial";
    if (scope === "Both") return true;
    return isDomestic ? scope === "Domestic" : scope === "Commercial";
  });
}
