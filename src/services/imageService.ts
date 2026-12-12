import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { Platform } from "react-native";

// ~180,000 Base64 chars ≈ ~135 KB raw JPEG (safe inside Firestore's 1 MB doc limit)
const MAX_BASE64_LENGTH = 180_000;

export class ImageProcessError extends Error {
  constructor(public readonly code: "process" | "too_large") {
    super(code);
    this.name = "ImageProcessError";
  }
}

export async function pickImageFromGallery(): Promise<{
  uri: string | null;
  permissionDenied?: boolean;
}> {
  if (Platform.OS !== "web") {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      return { uri: null, permissionDenied: true };
    }
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });

  if (result.canceled || !result.assets?.[0]?.uri) {
    return { uri: null };
  }
  return { uri: result.assets[0].uri };
}

export async function pickImageFromCamera(): Promise<{
  uri: string | null;
  permissionDenied?: boolean;
}> {
  const perm = await ImagePicker.requestCameraPermissionsAsync();
  if (!perm.granted) {
    return { uri: null, permissionDenied: true };
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ["images"],
    allowsEditing: true,
    aspect: [1, 1],
    quality: 0.7,
  });

  if (result.canceled || !result.assets?.[0]?.uri) {
    return { uri: null };
  }
  return { uri: result.assets[0].uri };
}

async function uriToDataUri(uri: string): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new ImageProcessError("process"));
      }
    };
    reader.onerror = () => reject(new ImageProcessError("process"));
    reader.readAsDataURL(blob);
  });
}

async function compressToDataUri(
  localUri: string,
  width: number,
  compress: number,
): Promise<string> {
  const context = ImageManipulator.manipulate(localUri).resize({ width });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({
    compress,
    format: SaveFormat.JPEG,
    base64: true,
  });

  if (saved.base64) {
    return `data:image/jpeg;base64,${saved.base64}`;
  }
  return uriToDataUri(saved.uri);
}

/**
 * Resizes and compresses a picked image into a small Base64 Data URI
 * ready to store directly inside Firestore at ₹0 Firebase Storage cost.
 */
export async function prepareSmallImageDataUri(
  localUri: string,
): Promise<string> {
  try {
    // Pass 1: 360px JPEG @ 55% quality (typically 15–35 KB)
    let dataUri = await compressToDataUri(localUri, 360, 0.55);

    // Pass 2: If still above limit, shrink further to 240px @ 45% quality
    if (dataUri.length > MAX_BASE64_LENGTH) {
      dataUri = await compressToDataUri(localUri, 240, 0.45);
    }

    if (dataUri.length > MAX_BASE64_LENGTH) {
      throw new ImageProcessError("too_large");
    }

    return dataUri;
  } catch (err) {
    if (err instanceof ImageProcessError) throw err;
    throw new ImageProcessError("process");
  }
}
