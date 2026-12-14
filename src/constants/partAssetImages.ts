import type { ImageProps } from "expo-image";

export interface BundledAssetImage {
  path: string; // Stored in Firestore, e.g. "assets/images/parts/solenoid_valve.jpg"
  fileName: string;
  label: string;
  source: ImageProps["source"];
}

// Excludes Expo template & app icon files so only your RO part photos appear in the gallery
const SYSTEM_IMAGE_PATTERNS: RegExp[] = [
  /^tabIcons\//i,
  /^android-icon-/i,
  /^dbf-/i,
  /^adaptive-icon\.png$/i,
  /^expo-/i,
  /^react-logo/i,
  /^(favicon|icon|logo-glow|splash-icon|tutorial-web)\.png$/i,
  /@[23]x\./i,
];

function formatAssetLabel(fileName: string): string {
  return fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function unwrapMetroAsset(
  mod: number | string | { uri?: string; default?: number | string },
): ImageProps["source"] {
  if (
    mod &&
    typeof mod === "object" &&
    "default" in mod &&
    mod.default !== undefined
  ) {
    return mod.default;
  }
  return mod as ImageProps["source"];
}

function loadBundledAssetImages(): BundledAssetImage[] {
  try {
    // Keep template and app icons out of Metro's asset context.
    const ctx = require.context(
      "../../assets/images/parts",
      true,
      /\.(png|jpe?g|webp)$/i,
    );

    const seen = new Set<string>();
    const results: BundledAssetImage[] = [];

    for (const key of ctx.keys()) {
      const relative = key.replace(/^\.\//, "").replace(/\\/g, "/");
      if (SYSTEM_IMAGE_PATTERNS.some((pattern) => pattern.test(relative))) {
        continue;
      }

      const fullPath = `assets/images/parts/${relative}`;
      if (seen.has(fullPath)) continue;
      seen.add(fullPath);

      const fileName = relative.split("/").pop() ?? relative;
      results.push({
        path: fullPath,
        fileName,
        label: formatAssetLabel(fileName),
        source: unwrapMetroAsset(ctx(key)),
      });
    }

    return results.sort((a, b) => a.label.localeCompare(b.label));
  } catch {
    return [];
  }
}

export const BUNDLED_PART_IMAGES: BundledAssetImage[] =
  loadBundledAssetImages();

const ASSET_SOURCE_BY_PATH = new Map<string, ImageProps["source"]>(
  BUNDLED_PART_IMAGES.map((img) => [img.path, img.source]),
);

export function isBundledAssetPath(value?: string | null): boolean {
  return Boolean(value && value.startsWith("assets/images/"));
}

/**
 * Resolves any stored `imageUrl` (bundled "assets/images/..." path, Base64 data URI,
 * local file URI, or remote URL) into a valid `expo-image` source.
 */
export function resolvePartImageSource(
  value?: string | null,
): ImageProps["source"] | null {
  if (!value) return null;
  if (isBundledAssetPath(value)) {
    return ASSET_SOURCE_BY_PATH.get(value) ?? null;
  }
  return { uri: value };
}
