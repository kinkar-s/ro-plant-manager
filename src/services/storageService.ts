import { storage } from "@/config/firebase";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import {
    deleteObject,
    getDownloadURL,
    ref,
    uploadBytes,
} from "firebase/storage";
import { Platform } from "react-native";

export interface UploadedImageResult {
  imageUrl: string;
  imagePath: string;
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
    quality: 0.8,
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
    quality: 0.8,
  });

  if (result.canceled || !result.assets?.[0]?.uri) {
    return { uri: null };
  }
  return { uri: result.assets[0].uri };
}

async function compressImageForUpload(localUri: string): Promise<string> {
  try {
    const context = ImageManipulator.manipulate(localUri).resize({
      width: 800,
    });
    const rendered = await context.renderAsync();
    const saved = await rendered.saveAsync({
      compress: 0.65,
      format: SaveFormat.JPEG,
    });
    return saved.uri;
  } catch {
    // Fallback to original URI if manipulation fails on a browser format
    return localUri;
  }
}

export async function uploadImageToStorage(
  storagePath: string,
  localUri: string,
): Promise<UploadedImageResult> {
  const compressedUri = await compressImageForUpload(localUri);
  const response = await fetch(compressedUri);
  const blob = await response.blob();

  const fileRef = ref(storage, storagePath);
  await uploadBytes(fileRef, blob, {
    contentType: blob.type || "image/jpeg",
  });

  const imageUrl = await getDownloadURL(fileRef);
  return { imageUrl, imagePath: storagePath };
}

export async function uploadInventoryPartImage(
  itemId: string,
  localUri: string,
): Promise<UploadedImageResult> {
  const storagePath = `ro-plant-manager/inventory/${itemId}/part_${Date.now()}.jpg`;
  return uploadImageToStorage(storagePath, localUri);
}

export async function deleteStorageFile(
  storagePath?: string | null,
): Promise<void> {
  if (!storagePath) return;
  try {
    await deleteObject(ref(storage, storagePath));
  } catch {
    // Ignore if already deleted or missing in Storage
  }
}
