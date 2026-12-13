import { Timestamp } from "firebase/firestore";

export type FirestoreTimestamp = Timestamp | string; // supports offline ISO strings

// ============================================================================
// MODULE 1: USERS & ACCESS
// ============================================================================
export type UserRole = "admin" | "store_manager" | "worker";
export type RecordStatus = "active" | "inactive";

export interface User {
  userId: string;
  fullName: string;
  mobileNumber: string; // 10-digit Login ID
  pin: string; // 4-digit numeric string (preserves leading zeros)
  role: UserRole;
  status: RecordStatus;
  assignedPlantIds: string[]; // used for worker accounts
  employeeCode?: string;
  completedTrainingDeviceIds?: string[]; // Module 7 progress (X / 11)
  lastLoginAt?: FirestoreTimestamp | null;
  createdBy: string;
  createdAt: FirestoreTimestamp;
  updatedBy?: string;
  updatedAt: FirestoreTimestamp;
}

export interface LocalUserSession {
  userId: string;
  fullName: string;
  mobileNumber: string;
  role: UserRole;
  assignedPlantIds: string[];
  // PIN is strictly never stored in AsyncStorage
}

// ============================================================================
// MODULE 2: 5-LEVEL ASSET HIERARCHY (Client -> Location -> Plant -> Unit -> Devices[])
// ============================================================================
export type ClientType =
  | "Temple"
  | "School"
  | "Hospital"
  | "Office"
  | "Factory"
  | "Residential Society"
  | "Other";

export type PlantType =
  | "Commercial RO"
  | "Domestic RO"
  | "Industrial RO"
  | "Institutional RO"
  | "Water ATM / Cooler"
  | "Softener / DM Plant"
  | "Other";

export type AssetStatus = "active" | "under_maintenance" | "inactive";
export type DeviceStatus = "active" | "faulty" | "under_repair" | "inactive";

export type DeviceCategory =
  | "control_panel"
  | "raw_water_pump"
  | "filter_vessel"
  | "backwash_valve"
  | "dosing_pump"
  | "micron_filter"
  | "low_pressure_switch"
  | "high_pressure_pump"
  | "ro_membrane"
  | "membrane_wash_valve"
  | "rotameters_gauges"
  | "pump_valve"
  | "custom";

export type DeviceActionType =
  | "clean"
  | "replace"
  | "backwash"
  | "media_replace"
  | "flush"
  | "chemical_wash"
  | "inspect"
  | "service"
  | "repair";

export interface Client {
  clientId: string;
  clientCode: string; // CLI001
  clientName: string;
  clientType: ClientType;
  contactPerson: string;
  contactNumber: string;
  email?: string;
  address?: string;
  notes?: string;
  status: RecordStatus;
  createdBy: string;
  createdByName: string;
  createdAt: FirestoreTimestamp;
  updatedBy?: string;
  updatedAt: FirestoreTimestamp;
}

export interface Location {
  locationId: string;
  locationCode: string; // LOC001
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
  createdBy: string;
  createdByName: string;
  createdAt: FirestoreTimestamp;
  updatedBy?: string;
  updatedAt: FirestoreTimestamp;
}

export interface PlantThresholds {
  maxProductTds?: number;
  maxRawTds?: number;
  minOperatingPressure?: number; // kg/cm²
  maxOperatingPressure?: number; // kg/cm²
}

export interface Plant {
  plantId: string;
  plantCode: string; // PLANT001
  clientId: string;
  clientName: string;
  locationId: string;
  locationName: string;
  plantName: string;
  plantType: PlantType; // Drives adaptive readings (Commercial vs Domestic RO)
  capacityLph: number;
  installationDate?: FirestoreTimestamp | null;
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  thresholds?: PlantThresholds;
  assignedWorkerIds: string[];
  status: AssetStatus;
  remarks?: string;
  createdBy: string;
  createdByName: string;
  createdAt: FirestoreTimestamp;
  updatedBy?: string;
  updatedAt: FirestoreTimestamp;
}

export interface UnitDevice {
  deviceId: string; // PANEL_1, FV_1, MF_1, etc.
  inventoryItemId?: string | null; // FK -> inventoryItems/{itemId}
  sequenceOrder: number;
  deviceCategory: DeviceCategory;
  instanceNumber: number;
  deviceLabel: string;
  subType?: string;
  brandAndModel?: string;
  technicalSpecs?: string;
  allowedActions: DeviceActionType[];
  consumableName?: string;
  workerPurposeNote?: string;
  installationDate?: FirestoreTimestamp | null;
  lastCleanedAt?: FirestoreTimestamp | null;
  lastReplacedAt?: FirestoreTimestamp | null;
  lastServicedAt?: FirestoreTimestamp | null;
  status: DeviceStatus;
  remarks?: string;
}

export interface PlantUnit {
  unitId: string;
  unitCode: string; // UNIT001
  plantId: string;
  plantName: string;
  clientId: string;
  locationId: string;
  unitName: string;
  unitType:
    | "RO Skid / Machine"
    | "Water Softener"
    | "DM Plant"
    | "UV / Ozonation Unit"
    | "Water Cooler / ATM"
    | "Other";
  capacityLph: number;
  powerConfiguration?: string; // e.g., "1:3 Model (1-Phase RWP + 3-Phase HPP)"
  manufacturer?: string;
  model?: string;
  serialNumber?: string;
  installationDate?: FirestoreTimestamp | null;
  devices: UnitDevice[];
  status: AssetStatus;
  remarks?: string;
  createdBy: string;
  createdByName: string;
  createdAt: FirestoreTimestamp;
  updatedBy?: string;
  updatedAt: FirestoreTimestamp;
}

export interface PlantAssignment {
  assignmentId: string;
  plantId: string;
  plantName: string;
  workerId: string;
  workerName: string;
  status: "active" | "removed";
  assignedAt: FirestoreTimestamp;
  assignedBy: string;
  removedAt?: FirestoreTimestamp | null;
  removedBy?: string | null;
}

// ============================================================================
// MODULE 3: DYNAMIC STORE INVENTORY
// ============================================================================
export type InventoryUnit =
  | "Pcs"
  | "Liters"
  | "Kg"
  | "Sets"
  | "Meters"
  | "Boxes";
export type StockMovementType = "IN" | "OUT" | "USED" | "DAMAGED" | "ADJUST";

export type PlantScope = "Commercial" | "Domestic" | "Both";

export interface InventoryItem {
  itemId: string;
  itemName: string;
  category?: string;
  unit: InventoryUnit;
  currentStock: number;
  minStockAlert: number;
  imageUrl?: string | null; // Small compressed Base64 Data URI
  // Store-Linked RO Unit Device Metadata
  plantScope?: PlantScope; // Commercial | Domestic | Both (default: Commercial)
  isUnitDevice?: boolean; // true = selectable when configuring RO Unit devices
  deviceCategory?: DeviceCategory; // Drives allowedActions on RO Units
  subType?: string; // e.g. "5-Micron PP Spun", "8040 Side-Port 300 PSI"
  brandAndModel?: string; // e.g. "LCM Intelligent RO Controller"
  technicalSpecs?: string; // e.g. "230V AC, 0-7 Bar"
  consumableName?: string; // Optional consumable replaced inside this device
  workerPurposeNote?: string; // Short operator description & maintenance tip
  notes?: string;
  status: RecordStatus;
  createdBy: string;
  createdAt: FirestoreTimestamp;
  updatedBy?: string;
  updatedAt: FirestoreTimestamp;
}

export interface StockHistoryEntry {
  historyId: string;
  itemId: string;
  itemName: string;
  type: StockMovementType;
  quantity: number;
  previousStock: number;
  newStock: number;
  plantId?: string;
  plantName?: string;
  unitId?: string;
  unitName?: string;
  deviceId?: string;
  deviceLabel?: string;
  remarks?: string;
  performedByUserId: string;
  performedByName: string;
  performedByRole: UserRole;
  createdAt: FirestoreTimestamp;
}

// ============================================================================
// MODULES 4 & 5: UNIFIED MAINTENANCE & RO READINGS (dailyReadings merged here)
// ============================================================================
export type VisitType =
  | "Routine Reading & Check"
  | "Filter Cleaning / Replacement"
  | "Vessel Backwash / Media"
  | "Domestic RO Service"
  | "Preventive Maintenance"
  | "Breakdown Repair"
  | "Membrane Service"
  | "Pump / Electrical"
  | "General Maintenance";

export interface OperationalReadings {
  rawWaterTds: number;
  productWaterTds: number;
  afterServiceProductTds?: number | null;
  // Commercial RO fields (omitted for Domestic RO)
  roFlowLph?: number | null;
  rejectFlowLph?: number | null;
  runningHours?: number | null;
  calculatedTotalLitres?: number | null; // Auto: roFlowLph * runningHours
  recoveryPercent?: number | null; // Auto: roFlowLph / (roFlowLph + rejectFlowLph) * 100
  inletPressure?: number | null; // Round Gauge #1 (kg/cm²)
  membranePressure?: number | null; // Round Gauge #2 (kg/cm²)
  pressureStatus?: "normal" | "too_high" | "too_low";
  panelErrorCode?: string; // None | LP | OL | DR | UV | OV | custom
  isTdsAlert: boolean;
  isPressureAlert: boolean;
  readingRemarks?: string;
}

export interface PlantHealthChecks {
  dosingDrumLevel: "proper" | "low" | "refilled";
  dosingPumpAirLock: boolean; // false = No Air, true = Air Found / Bled
  dosingPumpSoundAndWorking: "normal" | "abnormal_sound" | "not_working";
  autoBackwashWorking: "working_auto" | "checked_manually" | "issue_found";
  rawWaterTankStatus: "proper" | "low" | "empty";
  productWaterTankStatus: "proper" | "filling" | "low_empty";
}

export interface DeviceActionLog {
  deviceId: string;
  deviceLabel: string;
  deviceCategory: DeviceCategory;
  actionTaken: string; // cleaned | replaced | backwashed | media_replace | flush | chemical_wash | repaired | serviced
}

export interface PartUsedLog {
  itemId: string;
  itemName: string;
  unit: InventoryUnit;
  quantity: number;
  deviceId?: string;
  deviceLabel?: string;
  stockHistoryId?: string | null;
  stockSyncFlag: "deducted" | "pending" | "insufficient_stock_review";
}

export interface AdhocExpenseItem {
  title: string;
  amountInr: number;
  billPhotoUrl?: string | null;
}

export interface MaintenancePhoto {
  tag: "Before" | "After" | "Replaced Part" | "Problem / Damage";
  url: string; // Local URI when offline, Firebase Storage URL once synced
}

export interface MaintenanceLog {
  maintenanceId: string; // Client-generated UUID for duplicate-safe offline sync
  maintenanceCode?: string; // MAINT001
  clientId: string;
  clientName: string;
  locationId: string;
  locationName: string;
  plantId: string;
  plantName: string;
  unitId: string;
  unitName: string;
  plantType: PlantType;
  maintenanceDate: string; // YYYY-MM-DD
  maintenanceMonth: string; // YYYY-MM
  performedAt: FirestoreTimestamp;
  visitType: VisitType;
  hasReadings: boolean;
  hasMaintenanceWork: boolean;
  performedByUserId: string;
  performedByName: string;
  performedByMobile: string;
  performedByRole: "worker" | "admin";
  readings?: OperationalReadings | null;
  plantChecks?: PlantHealthChecks | null; // Commercial RO only
  deviceActions: DeviceActionLog[];
  partsUsed: PartUsedLog[];
  problemDescription?: string;
  workPerformed?: string;
  adhocExpenses: AdhocExpenseItem[];
  totalAdhocExpenseInr: number;
  expensePaidToWorker: boolean;
  expensePaidAt?: FirestoreTimestamp | null;
  photos: MaintenancePhoto[];
  reviewStatus: "submitted" | "reviewed" | "correction_required";
  reviewNote?: string;
  reviewedByUserId?: string;
  reviewedByName?: string;
  reviewedAt?: FirestoreTimestamp | null;
  syncStatus: "synced" | "pending_sync" | "needs_review";
  createdAt: FirestoreTimestamp;
}

// ============================================================================
// MODULE 6: SYSTEM SETTINGS, COUNTERS & ACTIVITY LOGS
// ============================================================================
export interface OrganizationSettings {
  organizationName: string;
  contactNumber: string;
  address: string;
  logoUrl?: string | null;
  currency: "INR";
  dateFormat: "DD-MM-YYYY";
  timeFormat: "12h";
  enableMaintenancePhotos: boolean;
  enableAdhocExpenses: boolean;
  updatedBy?: string;
  updatedAt?: FirestoreTimestamp;
}

export interface MasterCodeCounters {
  lastClientSeq: number;
  lastLocationSeq: number;
  lastPlantSeq: number;
  lastUnitSeq: number;
  lastMaintenanceSeq: number;
  lastOrderSeq?: number;
}

export interface ActivityLog {
  logId: string;
  action: string;
  summary: string;
  performedByUserId: string;
  performedByName: string;
  createdAt: FirestoreTimestamp;
}

export type PurchaseOrderStatus = "ordered" | "received" | "cancelled";
export type OrderShareChannel = "pdf" | "whatsapp" | "email";

export interface PurchaseOrderItem {
  itemId: string;
  itemName: string;
  category?: string;
  plantScope?: PlantScope;
  unit: InventoryUnit;
  currentStockAtOrder: number;
  orderQty: number;
  brandAndModel?: string;
  subType?: string;
  technicalSpecs?: string;
}

export interface PurchaseOrder {
  orderId: string;
  orderCode: string; // ORD001, ORD002...
  orderDate: string; // YYYY-MM-DD
  dealerName: string;
  dealerPhone: string;
  dealerEmail: string;
  remarks: string;
  includeCurrentStock: boolean;
  items: PurchaseOrderItem[];
  totalItemsCount: number;
  totalOrderQty: number;
  sharedVia: OrderShareChannel[];
  status: PurchaseOrderStatus;
  createdByUserId: string;
  createdByName: string;
  createdByRole: UserRole;
  createdAt: FirestoreTimestamp;
  receivedByUserId?: string | null;
  receivedByName?: string | null;
  receivedAt?: FirestoreTimestamp | null;
  cancelledByName?: string | null;
  cancelledAt?: FirestoreTimestamp | null;
}
