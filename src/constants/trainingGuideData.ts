import type { AppLanguage } from "@/constants/i18n";
import { MODULES_1_TO_3 } from "@/constants/training/modules1to3";
import { MODULES_4_TO_5 } from "@/constants/training/modules4to5";
import { MODULES_6_TO_10 } from "@/constants/training/modules6to10";
import { LocalizedText, TrainingModule } from "@/types/models";

export const DEFAULT_TRAINING_MODULES: TrainingModule[] = [
  ...MODULES_1_TO_3,
  ...MODULES_4_TO_5,
  ...MODULES_6_TO_10,
].sort((a, b) => a.order - b.order);

export const DEFAULT_TRAINING_MODULE_IDS = new Set(
  DEFAULT_TRAINING_MODULES.map((m) => m.moduleId),
);

export function getLocalizedText(
  value: LocalizedText | undefined | null,
  lang: AppLanguage,
): string {
  if (!value) return "";
  const primary = value[lang]?.trim();
  if (primary) return primary;
  return value.en?.trim() || value.hi?.trim() || value.gu?.trim() || "";
}
