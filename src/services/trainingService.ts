import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/constants/collections";
import type { AppLanguage } from "@/constants/i18n";
import {
    DEFAULT_TRAINING_MODULE_IDS,
    DEFAULT_TRAINING_MODULES,
    getLocalizedText,
} from "@/constants/trainingGuideData";
import { logAdminActivity } from "@/services/activityLogService";
import { exportHtmlAsPdf } from "@/services/reportService";
import {
    LocalUserSession,
    OrganizationSettings,
    TrainingModule,
    User,
} from "@/types/models";
import {
    buildOrgHeaderHtml,
    buildPdfFooterHtml,
    PDF_BASE_CSS,
} from "@/utils/pdfTemplate";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
    collection,
    deleteDoc,
    doc,
    getDoc,
    getDocs,
    serverTimestamp,
    setDoc,
    updateDoc,
} from "firebase/firestore";

const TRAINING_CACHE_KEY = "ro_merged_training_modules_v1";
const COMPLETED_MODULES_KEY_PREFIX = "ro_completed_training_modules_v1_";

function mergeBaseWithOverrides(overrides: TrainingModule[]): TrainingModule[] {
  const overrideMap = new Map<string, TrainingModule>();
  overrides.forEach((o) => overrideMap.set(o.moduleId, o));

  const mergedBase: TrainingModule[] = DEFAULT_TRAINING_MODULES.map((base) => {
    const customOverride = overrideMap.get(base.moduleId);
    if (!customOverride) return base;
    return {
      ...base,
      ...customOverride,
      moduleId: base.moduleId,
      isCustom: false,
      isEditedOverride: true,
    };
  });

  const appendedCustom: TrainingModule[] = overrides
    .filter(
      (o) => !DEFAULT_TRAINING_MODULE_IDS.has(o.moduleId) && !o.isArchived,
    )
    .map((o) => ({
      ...o,
      isCustom: true,
      isEditedOverride: false,
    }));

  return [...mergedBase, ...appendedCustom].sort((a, b) => a.order - b.order);
}

export async function getCachedTrainingModules(): Promise<TrainingModule[]> {
  try {
    const raw = await AsyncStorage.getItem(TRAINING_CACHE_KEY);
    if (!raw) return DEFAULT_TRAINING_MODULES;
    const parsed = JSON.parse(raw) as TrainingModule[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : DEFAULT_TRAINING_MODULES;
  } catch {
    return DEFAULT_TRAINING_MODULES;
  }
}

export async function getMergedTrainingModules(
  isOnline = true,
): Promise<TrainingModule[]> {
  if (!isOnline) {
    return getCachedTrainingModules();
  }

  try {
    const snap = await getDocs(collection(db, COLLECTIONS.TRAINING_OVERRIDES));
    const overrides: TrainingModule[] = snap.docs.map((d) => ({
      ...(d.data() as Omit<TrainingModule, "moduleId">),
      moduleId: d.id,
    }));

    const merged = mergeBaseWithOverrides(overrides);
    await AsyncStorage.setItem(TRAINING_CACHE_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return getCachedTrainingModules();
  }
}

export async function saveTrainingModuleOverride(
  moduleData: TrainingModule,
  actor: LocalUserSession,
): Promise<TrainingModule> {
  const isDefault = DEFAULT_TRAINING_MODULE_IDS.has(moduleData.moduleId);
  const payload = {
    order: moduleData.order,
    icon: moduleData.icon || "book-outline",
    accent: moduleData.accent || "blue",
    title: moduleData.title,
    subtitle: moduleData.subtitle,
    badgeLabel: moduleData.badgeLabel ?? {
      en: `Module ${moduleData.order}`,
      hi: `मॉड्यूल ${moduleData.order}`,
      gu: `મોડ્યુલ ${moduleData.order}`,
    },
    sections: moduleData.sections,
    isCustom: !isDefault,
    isEditedOverride: isDefault,
    isArchived: false,
    updatedBy: actor.userId,
    updatedAt: serverTimestamp(),
  };

  await setDoc(
    doc(db, COLLECTIONS.TRAINING_OVERRIDES, moduleData.moduleId),
    payload,
    { merge: true },
  );

  await logAdminActivity(
    actor,
    isDefault ? "TRAINING_MODULE_UPDATED" : "TRAINING_MODULE_CREATED",
    `${isDefault ? "Updated" : "Added"} training module "${moduleData.title.en}"`,
  );

  const saved: TrainingModule = {
    ...moduleData,
    isCustom: !isDefault,
    isEditedOverride: isDefault,
    updatedBy: actor.userId,
    updatedAt: new Date().toISOString(),
  };

  // Refresh local cache immediately
  await getMergedTrainingModules(true);
  return saved;
}

export async function resetTrainingModuleToDefault(
  moduleId: string,
  actor: LocalUserSession,
): Promise<void> {
  await deleteDoc(doc(db, COLLECTIONS.TRAINING_OVERRIDES, moduleId));
  await logAdminActivity(
    actor,
    "TRAINING_MODULE_RESET",
    `Reset training module ${moduleId} back to default guide`,
  );
  await getMergedTrainingModules(true);
}

export async function deleteCustomTrainingModule(
  moduleId: string,
  actor: LocalUserSession,
): Promise<void> {
  if (DEFAULT_TRAINING_MODULE_IDS.has(moduleId)) return;
  await deleteDoc(doc(db, COLLECTIONS.TRAINING_OVERRIDES, moduleId));
  await logAdminActivity(
    actor,
    "TRAINING_MODULE_DELETED",
    `Deleted custom training module ${moduleId}`,
  );
  await getMergedTrainingModules(true);
}

// ============================================================================
// WORKER TRAINING COMPLETION TRACKER (Offline + Firestore Synced)
// ============================================================================
export async function getCompletedTrainingModuleIds(
  userId: string,
  isOnline = true,
): Promise<string[]> {
  const storageKey = `${COMPLETED_MODULES_KEY_PREFIX}${userId}`;
  if (isOnline) {
    try {
      const snap = await getDoc(doc(db, COLLECTIONS.USERS, userId));
      if (snap.exists()) {
        const data = snap.data() as Partial<User>;
        const ids = Array.isArray(data.completedTrainingModuleIds)
          ? data.completedTrainingModuleIds
          : [];
        await AsyncStorage.setItem(storageKey, JSON.stringify(ids));
        return ids;
      }
    } catch {
      // Fallback to local cache
    }
  }

  try {
    const raw = await AsyncStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export async function toggleTrainingModuleCompletion(
  userId: string,
  moduleId: string,
  currentIds: string[],
  isOnline = true,
): Promise<string[]> {
  const exists = currentIds.includes(moduleId);
  const nextIds = exists
    ? currentIds.filter((id) => id !== moduleId)
    : [...currentIds, moduleId];

  const storageKey = `${COMPLETED_MODULES_KEY_PREFIX}${userId}`;
  await AsyncStorage.setItem(storageKey, JSON.stringify(nextIds));

  if (isOnline) {
    try {
      await updateDoc(doc(db, COLLECTIONS.USERS, userId), {
        completedTrainingModuleIds: nextIds,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Saved locally even if network hiccups
    }
  }

  return nextIds;
}

// ============================================================================
// SPEECH TEXT BUILDER (FOR OFFLINE EXPO-SPEECH READ-ALOUD)
// ============================================================================
export function buildModuleSpeechText(
  moduleData: TrainingModule,
  lang: AppLanguage,
): string {
  const parts: string[] = [
    getLocalizedText(moduleData.title, lang),
    getLocalizedText(moduleData.subtitle, lang),
  ];

  for (const sec of moduleData.sections) {
    parts.push(getLocalizedText(sec.title, lang));
    for (const block of sec.blocks) {
      if (block.type === "text") {
        if (block.heading) parts.push(getLocalizedText(block.heading, lang));
        parts.push(getLocalizedText(block.body, lang));
      } else if (block.type === "callout") {
        parts.push(getLocalizedText(block.title, lang));
        parts.push(getLocalizedText(block.body, lang));
      } else if (block.type === "bullets") {
        if (block.heading) parts.push(getLocalizedText(block.heading, lang));
        block.items.forEach((item) => parts.push(getLocalizedText(item, lang)));
      } else if (block.type === "steps") {
        if (block.heading) parts.push(getLocalizedText(block.heading, lang));
        block.steps.forEach((s) => {
          parts.push(getLocalizedText(s.title, lang));
          parts.push(getLocalizedText(s.detail, lang));
        });
      } else if (block.type === "kv") {
        if (block.heading) parts.push(getLocalizedText(block.heading, lang));
        block.rows.forEach((r) => {
          parts.push(
            `${getLocalizedText(r.key, lang)}: ${getLocalizedText(r.value, lang)}`,
          );
        });
      }
    }
  }

  // Keep under platform speech buffer limits (~3,500 chars)
  return parts.filter(Boolean).join(". ").slice(0, 3500);
}

// ============================================================================
// MODULE 10: BRANDED PRINTABLE BLANK LOGSHEETS (A4 LANDSCAPE PDF)
// ============================================================================
export async function exportBlankLogsheetPdf(
  sheetKind: "daily_shift" | "cip_record",
  org: OrganizationSettings,
): Promise<void> {
  const isShift = sheetKind === "daily_shift";
  const title = isShift
    ? "Daily RO Plant Shift Operations Logsheet"
    : "RO Membrane Auto-Wash & CIP Chemical Cleaning Record";
  const subtitle =
    "Plant Name / Site: _______________________   |   Panel Model: [ ] 1:3 (3-Ph)  [ ] 1:1 (1-Ph)   |   Month / Year: ___________";

  const headers = isShift
    ? [
        "Date / Time",
        "Grid Volt (V)",
        "RWP (Amp)",
        "HPP (Amp)",
        "Inlet / Rej. Press. (Bar)",
        "RO Flow (LPH)",
        "Reject Flow (LPH)",
        "RO TDS (ppm)",
        "Dosing / PP / Backwash",
        "Operator Sign",
      ]
    : [
        "Date",
        "Wash Type (Auto FSV / Alk CIP / Acid CIP)",
        "Before Wash (Press / Flow / TDS)",
        "After Wash (Press / Flow / TDS)",
        "Chemical Used / pH / Remarks",
        "Operator / Tech Sign",
      ];

  const rowCount = isShift ? 16 : 12;
  const blankRows = Array.from({ length: rowCount })
    .map(
      () =>
        `<tr>${headers
          .map(
            () =>
              `<td style="height:24px;border:1px solid #CBD5E1;">&nbsp;</td>`,
          )
          .join("")}</tr>`,
    )
    .join("");

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${title}</title>
        ${PDF_BASE_CSS}
        <style>
          @page { size: A4 landscape; margin: 10mm; }
          th { border: 1px solid #0E5696; font-size: 9.5px; padding: 6px; }
          td { font-size: 9.5px; }
        </style>
      </head>
      <body>
        ${buildOrgHeaderHtml(org, title, subtitle)}
        <table>
          <thead>
            <tr>${headers.map((h) => `<th>${h}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${blankRows}
          </tbody>
        </table>
        ${buildPdfFooterHtml(org, "Keep printed copies beside the LCM Control Panel")}
      </body>
    </html>
  `;

  await exportHtmlAsPdf(html, title);
}
