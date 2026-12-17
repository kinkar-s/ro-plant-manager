import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/constants/collections";
import { logAdminActivity } from "@/services/activityLogService";
import { getNextSequentialCode } from "@/services/counterService";
import {
  AssetStatus,
  Client,
  ClientType,
  LocalUserSession,
  Location,
  Plant,
  PlantAssignment,
  PlantThresholds,
  PlantType,
  PlantUnit,
  RecordStatus,
  UnitDevice,
  User,
} from "@/types/models";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";

const WORKER_ASSETS_CACHE_KEY = "ro_worker_cached_assets_v1";
const CLIENT_CACHE_PREFIX = "ro_client_cache_v1_";

// ============================================================================
// CLIENTS
// ============================================================================
export async function getAllClients(): Promise<Client[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.CLIENTS));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<Client, "clientId">), clientId: d.id }))
    .sort((a, b) => a.clientName.localeCompare(b.clientName));
}

export async function getCachedClientById(
  clientId: string,
): Promise<Client | null> {
  if (!clientId) return null;
  try {
    const raw = await AsyncStorage.getItem(`${CLIENT_CACHE_PREFIX}${clientId}`);
    return raw ? (JSON.parse(raw) as Client) : null;
  } catch {
    return null;
  }
}

export async function getClientById(
  clientId: string,
  isOnline = true,
): Promise<Client | null> {
  if (!clientId) return null;
  if (!isOnline) return getCachedClientById(clientId);
  try {
    const snap = await getDoc(doc(db, COLLECTIONS.CLIENTS, clientId));
    if (!snap.exists()) return getCachedClientById(clientId);
    const clientData: Client = {
      ...(snap.data() as Omit<Client, "clientId">),
      clientId: snap.id,
    };
    await AsyncStorage.setItem(
      `${CLIENT_CACHE_PREFIX}${clientId}`,
      JSON.stringify(clientData),
    );
    return clientData;
  } catch {
    return getCachedClientById(clientId);
  }
}

export interface ClientFormInput {
  clientName: string;
  clientType: ClientType;
  contactPerson: string;
  contactNumber: string;
  email?: string;
  address?: string;
  notes?: string;
  status: RecordStatus;
}

export async function createClient(
  input: ClientFormInput,
  actor: LocalUserSession,
): Promise<Client> {
  const clientCode = await getNextSequentialCode("client");
  const payload = {
    clientCode,
    clientName: input.clientName.trim(),
    clientType: input.clientType,
    contactPerson: input.contactPerson.trim(),
    contactNumber: input.contactNumber.trim(),
    email: input.email?.trim() || "",
    address: input.address?.trim() || "",
    notes: input.notes?.trim() || "",
    status: input.status,
    createdBy: actor.userId,
    createdByName: actor.fullName,
    createdAt: serverTimestamp(),
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  };

  const ref = await addDoc(collection(db, COLLECTIONS.CLIENTS), payload);
  await logAdminActivity(
    actor,
    "CLIENT_CREATED",
    `Created client ${clientCode} - ${payload.clientName}`,
  );

  return {
    ...payload,
    clientId: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function updateClient(
  clientId: string,
  input: ClientFormInput,
  actor: LocalUserSession,
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.CLIENTS, clientId), {
    clientName: input.clientName.trim(),
    clientType: input.clientType,
    contactPerson: input.contactPerson.trim(),
    contactNumber: input.contactNumber.trim(),
    email: input.email?.trim() || "",
    address: input.address?.trim() || "",
    notes: input.notes?.trim() || "",
    status: input.status,
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  });
  await logAdminActivity(
    actor,
    "CLIENT_UPDATED",
    `Updated client ${input.clientName.trim()}`,
  );
}

// ============================================================================
// LOCATIONS
// ============================================================================
export async function getAllLocations(): Promise<Location[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.LOCATIONS));
  return snap.docs
    .map((d) => ({
      ...(d.data() as Omit<Location, "locationId">),
      locationId: d.id,
    }))
    .sort((a, b) => a.locationName.localeCompare(b.locationName));
}

export async function getLocationsByClient(
  clientId: string,
): Promise<Location[]> {
  const q = query(
    collection(db, COLLECTIONS.LOCATIONS),
    where("clientId", "==", clientId),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({
      ...(d.data() as Omit<Location, "locationId">),
      locationId: d.id,
    }))
    .sort((a, b) => a.locationName.localeCompare(b.locationName));
}

export interface LocationFormInput {
  clientId: string;
  clientName: string;
  locationName: string;
  address: string;
  city: string;
  state: string;
  pinCode?: string;
  contactPerson?: string;
  contactNumber?: string;
  notes?: string;
  status: RecordStatus;
}

export async function createLocation(
  input: LocationFormInput,
  actor: LocalUserSession,
): Promise<Location> {
  const locationCode = await getNextSequentialCode("location");
  const payload = {
    locationCode,
    clientId: input.clientId,
    clientName: input.clientName,
    locationName: input.locationName.trim(),
    address: input.address.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    pinCode: input.pinCode?.trim() || "",
    contactPerson: input.contactPerson?.trim() || "",
    contactNumber: input.contactNumber?.trim() || "",
    notes: input.notes?.trim() || "",
    status: input.status,
    createdBy: actor.userId,
    createdByName: actor.fullName,
    createdAt: serverTimestamp(),
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  };

  const ref = await addDoc(collection(db, COLLECTIONS.LOCATIONS), payload);
  await logAdminActivity(
    actor,
    "LOCATION_CREATED",
    `Created location ${locationCode} - ${payload.locationName}`,
  );

  return {
    ...payload,
    locationId: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function updateLocation(
  locationId: string,
  input: LocationFormInput,
  actor: LocalUserSession,
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.LOCATIONS, locationId), {
    locationName: input.locationName.trim(),
    address: input.address.trim(),
    city: input.city.trim(),
    state: input.state.trim(),
    pinCode: input.pinCode?.trim() || "",
    contactPerson: input.contactPerson?.trim() || "",
    contactNumber: input.contactNumber?.trim() || "",
    notes: input.notes?.trim() || "",
    status: input.status,
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  });
}

// ============================================================================
// RO PLANTS
// ============================================================================
export async function getAllPlants(): Promise<Plant[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.PLANTS));
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<Plant, "plantId">), plantId: d.id }))
    .sort((a, b) => a.plantName.localeCompare(b.plantName));
}

export async function getAssignedPlantsForWorker(
  workerId: string,
): Promise<Plant[]> {
  const q = query(
    collection(db, COLLECTIONS.PLANTS),
    where("assignedWorkerIds", "array-contains", workerId),
    where("status", "==", "active"),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<Plant, "plantId">), plantId: d.id }))
    .sort((a, b) => a.plantName.localeCompare(b.plantName));
}

export async function getPlantById(plantId: string): Promise<Plant | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.PLANTS, plantId));
  if (!snap.exists()) return null;
  return { ...(snap.data() as Omit<Plant, "plantId">), plantId: snap.id };
}

export interface PlantFormInput {
  clientId: string;
  clientName: string;
  locationId: string;
  locationName: string;
  plantName: string;
  plantType: PlantType;
  capacityLph: number;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  thresholds?: PlantThresholds;
  status: AssetStatus;
  remarks?: string;
  maintenanceIntervalDays?: number | null;
}

export async function createPlant(
  input: PlantFormInput,
  actor: LocalUserSession,
): Promise<Plant> {
  const plantCode = await getNextSequentialCode("plant");
  const payload = {
    plantCode,
    clientId: input.clientId,
    clientName: input.clientName,
    locationId: input.locationId,
    locationName: input.locationName,
    plantName: input.plantName.trim(),
    plantType: input.plantType,
    capacityLph: Number(input.capacityLph) || 0,
    manufacturer: input.manufacturer?.trim() || "",
    model: input.model?.trim() || "",
    serialNumber: input.serialNumber?.trim() || "",
    thresholds: input.thresholds ?? {
      maxProductTds: 100,
      minOperatingPressure: 6,
      maxOperatingPressure: 14,
    },
    assignedWorkerIds: [] as string[],
    status: input.status,
    remarks: input.remarks?.trim() || "",
    maintenanceIntervalDays:
      input.maintenanceIntervalDays && input.maintenanceIntervalDays > 0
        ? Math.floor(input.maintenanceIntervalDays)
        : null,
    lastMaintenanceDate: null,
    createdBy: actor.userId,
    createdByName: actor.fullName,
    createdAt: serverTimestamp(),
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  };

  const ref = await addDoc(collection(db, COLLECTIONS.PLANTS), payload);
  await logAdminActivity(
    actor,
    "PLANT_CREATED",
    `Created plant ${plantCode} - ${payload.plantName} (${payload.plantType})`,
  );

  return {
    ...payload,
    plantId: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function updatePlant(
  plantId: string,
  input: PlantFormInput,
  actor: LocalUserSession,
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.PLANTS, plantId), {
    clientId: input.clientId,
    clientName: input.clientName,
    locationId: input.locationId,
    locationName: input.locationName,
    plantName: input.plantName.trim(),
    plantType: input.plantType,
    capacityLph: Number(input.capacityLph) || 0,
    manufacturer: input.manufacturer?.trim() || "",
    model: input.model?.trim() || "",
    serialNumber: input.serialNumber?.trim() || "",
    thresholds: input.thresholds ?? {},
    status: input.status,
    remarks: input.remarks?.trim() || "",
    maintenanceIntervalDays:
      input.maintenanceIntervalDays && input.maintenanceIntervalDays > 0
        ? Math.floor(input.maintenanceIntervalDays)
        : null,
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  });
  await logAdminActivity(
    actor,
    "PLANT_UPDATED",
    `Updated plant ${input.plantName.trim()}`,
  );
}

// ============================================================================
// RO UNITS & EMBEDDED DEVICES[]
// ============================================================================
export async function getUnitsByPlant(plantId: string): Promise<PlantUnit[]> {
  const q = query(
    collection(db, COLLECTIONS.PLANT_UNITS),
    where("plantId", "==", plantId),
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ ...(d.data() as Omit<PlantUnit, "unitId">), unitId: d.id }))
    .sort((a, b) => a.unitCode.localeCompare(b.unitCode));
}

export async function getUnitById(unitId: string): Promise<PlantUnit | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.PLANT_UNITS, unitId));
  if (!snap.exists()) return null;
  return { ...(snap.data() as Omit<PlantUnit, "unitId">), unitId: snap.id };
}

export interface PlantUnitFormInput {
  plantId: string;
  plantName: string;
  clientId: string;
  locationId: string;
  unitName: string;
  unitType: PlantUnit["unitType"];
  capacityLph: number;
  powerConfiguration?: string;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  devices: UnitDevice[];
  status: AssetStatus;
  remarks?: string;
}

export async function createPlantUnit(
  input: PlantUnitFormInput,
  actor: LocalUserSession,
): Promise<PlantUnit> {
  const unitCode = await getNextSequentialCode("unit");
  const payload = {
    unitCode,
    plantId: input.plantId,
    plantName: input.plantName,
    clientId: input.clientId,
    locationId: input.locationId,
    unitName: input.unitName.trim(),
    unitType: input.unitType,
    capacityLph: Number(input.capacityLph) || 0,
    powerConfiguration: input.powerConfiguration?.trim() || "",
    manufacturer: input.manufacturer?.trim() || "",
    model: input.model?.trim() || "",
    serialNumber: input.serialNumber?.trim() || "",
    devices: input.devices,
    status: input.status,
    remarks: input.remarks?.trim() || "",
    createdBy: actor.userId,
    createdByName: actor.fullName,
    createdAt: serverTimestamp(),
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  };

  const ref = await addDoc(collection(db, COLLECTIONS.PLANT_UNITS), payload);
  await logAdminActivity(
    actor,
    "UNIT_CREATED",
    `Created unit ${unitCode} - ${payload.unitName} (${input.devices.length} devices)`,
  );

  return {
    ...payload,
    unitId: ref.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function updatePlantUnit(
  unitId: string,
  input: PlantUnitFormInput,
  actor: LocalUserSession,
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.PLANT_UNITS, unitId), {
    unitName: input.unitName.trim(),
    unitType: input.unitType,
    capacityLph: Number(input.capacityLph) || 0,
    powerConfiguration: input.powerConfiguration?.trim() || "",
    manufacturer: input.manufacturer?.trim() || "",
    model: input.model?.trim() || "",
    serialNumber: input.serialNumber?.trim() || "",
    devices: input.devices,
    status: input.status,
    remarks: input.remarks?.trim() || "",
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  });
  await logAdminActivity(
    actor,
    "UNIT_UPDATED",
    `Updated unit ${input.unitName.trim()}`,
  );
}

// ============================================================================
// ATOMIC WORKER-TO-PLANT BATCH ASSIGNMENT SYNC
// ============================================================================
export async function syncPlantWorkerAssignments(
  plant: Plant,
  nextWorkerIds: string[],
  allWorkers: User[],
  actor: LocalUserSession,
): Promise<void> {
  const prevIds = new Set(plant.assignedWorkerIds ?? []);
  const nextIds = new Set(nextWorkerIds);

  const addedIds = nextWorkerIds.filter((id) => !prevIds.has(id));
  const removedIds = Array.from(prevIds).filter((id) => !nextIds.has(id));

  const batch = writeBatch(db);

  // 1. Update plant.assignedWorkerIds
  batch.update(doc(db, COLLECTIONS.PLANTS, plant.plantId), {
    assignedWorkerIds: nextWorkerIds,
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  });

  // 2. Mirror additions into users.assignedPlantIds + plantAssignments history
  for (const workerId of addedIds) {
    const worker = allWorkers.find((w) => w.userId === workerId);
    batch.update(doc(db, COLLECTIONS.USERS, workerId), {
      assignedPlantIds: arrayUnion(plant.plantId),
      updatedBy: actor.userId,
      updatedAt: serverTimestamp(),
    });

    const assignRef = doc(collection(db, COLLECTIONS.PLANT_ASSIGNMENTS));
    const record: Omit<PlantAssignment, "assignmentId" | "assignedAt"> & {
      assignedAt: ReturnType<typeof serverTimestamp>;
    } = {
      plantId: plant.plantId,
      plantName: plant.plantName,
      workerId,
      workerName: worker?.fullName ?? "Worker",
      status: "active",
      assignedAt: serverTimestamp(),
      assignedBy: actor.userId,
      removedAt: null,
      removedBy: null,
    };
    batch.set(assignRef, record);
  }

  // 3. Mirror removals into users.assignedPlantIds + close active plantAssignments rows
  for (const workerId of removedIds) {
    batch.update(doc(db, COLLECTIONS.USERS, workerId), {
      assignedPlantIds: arrayRemove(plant.plantId),
      updatedBy: actor.userId,
      updatedAt: serverTimestamp(),
    });

    const activeQ = query(
      collection(db, COLLECTIONS.PLANT_ASSIGNMENTS),
      where("plantId", "==", plant.plantId),
      where("workerId", "==", workerId),
      where("status", "==", "active"),
    );
    const activeSnap = await getDocs(activeQ);
    activeSnap.docs.forEach((d) => {
      batch.update(d.ref, {
        status: "removed",
        removedAt: serverTimestamp(),
        removedBy: actor.userId,
      });
    });
  }

  await batch.commit();
  await logAdminActivity(
    actor,
    "PLANT_ASSIGNMENTS_UPDATED",
    `Updated worker assignments for ${plant.plantName} (+${addedIds.length} / -${removedIds.length})`,
  );
}

// ============================================================================
// OFFLINE WORKER ASSET CACHE (AsyncStorage)
// ============================================================================
export interface CachedWorkerAssets {
  plants: Plant[];
  unitsByPlantId: Record<string, PlantUnit[]>;
  cachedAt: string;
}

export async function fetchAndCacheWorkerAssets(
  workerId: string,
): Promise<CachedWorkerAssets> {
  const plants = await getAssignedPlantsForWorker(workerId);
  const unitsByPlantId: Record<string, PlantUnit[]> = {};

  await Promise.all(
    plants.map(async (p) => {
      unitsByPlantId[p.plantId] = await getUnitsByPlant(p.plantId);
    }),
  );

  const uniqueClientIds = Array.from(
    new Set(plants.map((p) => p.clientId).filter(Boolean)),
  );
  await Promise.all(
    uniqueClientIds.map((clientId) => getClientById(clientId, true)),
  );

  const payload: CachedWorkerAssets = {
    plants,
    unitsByPlantId,
    cachedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(WORKER_ASSETS_CACHE_KEY, JSON.stringify(payload));
  return payload;
}

export async function getCachedWorkerAssets(): Promise<CachedWorkerAssets | null> {
  const raw = await AsyncStorage.getItem(WORKER_ASSETS_CACHE_KEY);
  return raw ? (JSON.parse(raw) as CachedWorkerAssets) : null;
}
