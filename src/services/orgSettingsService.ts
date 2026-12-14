import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/constants/collections";
import { logAdminActivity } from "@/services/activityLogService";
import { LocalUserSession, OrganizationSettings } from "@/types/models";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";

const ORG_SETTINGS_DOC_ID = "organization";
const ORG_SETTINGS_CACHE_KEY = "ro_org_settings_cache_v1";

export const DEFAULT_ORG_SETTINGS: OrganizationSettings = {
  organizationName: "Dada Bhagwan Foundation — RO Seva",
  contactNumber: "",
  address: "",
  logoUrl: null,
  currency: "INR",
  dateFormat: "DD-MM-YYYY",
  timeFormat: "12h",
  enableMaintenancePhotos: true,
  enableAdhocExpenses: true,
};

export async function getCachedOrganizationSettings(): Promise<OrganizationSettings> {
  try {
    const raw = await AsyncStorage.getItem(ORG_SETTINGS_CACHE_KEY);
    if (!raw) return DEFAULT_ORG_SETTINGS;
    return {
      ...DEFAULT_ORG_SETTINGS,
      ...(JSON.parse(raw) as Partial<OrganizationSettings>),
    };
  } catch {
    return DEFAULT_ORG_SETTINGS;
  }
}

export async function getOrganizationSettings(): Promise<OrganizationSettings> {
  try {
    const snap = await getDoc(
      doc(db, COLLECTIONS.APP_SETTINGS, ORG_SETTINGS_DOC_ID),
    );
    if (!snap.exists()) {
      return getCachedOrganizationSettings();
    }
    const merged: OrganizationSettings = {
      ...DEFAULT_ORG_SETTINGS,
      ...(snap.data() as Partial<OrganizationSettings>),
    };
    await AsyncStorage.setItem(ORG_SETTINGS_CACHE_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return getCachedOrganizationSettings();
  }
}

export interface SaveOrgSettingsInput {
  organizationName: string;
  contactNumber: string;
  address: string;
  logoUrl?: string | null;
  enableMaintenancePhotos: boolean;
  enableAdhocExpenses: boolean;
}

export async function saveOrganizationSettings(
  input: SaveOrgSettingsInput,
  actor: LocalUserSession,
): Promise<OrganizationSettings> {
  const payload = {
    organizationName:
      input.organizationName.trim() || DEFAULT_ORG_SETTINGS.organizationName,
    contactNumber: input.contactNumber.trim(),
    address: input.address.trim(),
    logoUrl: input.logoUrl ?? null,
    currency: "INR" as const,
    dateFormat: "DD-MM-YYYY" as const,
    timeFormat: "12h" as const,
    enableMaintenancePhotos: input.enableMaintenancePhotos,
    enableAdhocExpenses: input.enableAdhocExpenses,
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  };

  await setDoc(
    doc(db, COLLECTIONS.APP_SETTINGS, ORG_SETTINGS_DOC_ID),
    payload,
    { merge: true },
  );

  const saved: OrganizationSettings = {
    ...payload,
    updatedAt: new Date().toISOString(),
  };
  await AsyncStorage.setItem(ORG_SETTINGS_CACHE_KEY, JSON.stringify(saved));

  await logAdminActivity(
    actor,
    "ORG_SETTINGS_UPDATED",
    `Updated organization profile (${saved.organizationName})`,
  );

  return saved;
}
