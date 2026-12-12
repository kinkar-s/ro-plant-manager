import {
    AppButton,
    AppCard,
    AppInput,
    AppScreen,
    SelectChip,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    createInventoryItem,
    DEFAULT_INVENTORY_CATEGORIES,
    getInventoryItemById,
    INVENTORY_UNITS,
    InventoryServiceError,
    updateInventoryItem,
} from "@/services/inventoryService";
import {
    pickImageFromCamera,
    pickImageFromGallery,
} from "@/services/storageService";
import { InventoryUnit, RecordStatus } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function InventoryItemFormScreen() {
  const { itemId } = useLocalSearchParams<{ itemId?: string }>();
  const isEdit = Boolean(itemId);

  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [itemName, setItemName] = useState("");
  const [category, setCategory] = useState("Filter");
  const [unit, setUnit] = useState<InventoryUnit>("Pcs");
  const [minStockAlert, setMinStockAlert] = useState("5");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<RecordStatus>("active");

  // Image state
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [existingImagePath, setExistingImagePath] = useState<string | null>(
    null,
  );
  const [localImageUri, setLocalImageUri] = useState<string | null>(null);
  const [removeExistingImage, setRemoveExistingImage] = useState(false);

  useEffect(() => {
    if (!isEdit || !itemId) return;
    const load = async () => {
      try {
        const existing = await getInventoryItemById(itemId);
        if (existing) {
          setItemName(existing.itemName);
          setCategory(existing.category ?? "Other");
          setUnit(existing.unit);
          setMinStockAlert(String(existing.minStockAlert ?? 5));
          setNotes(existing.notes ?? "");
          setStatus(existing.status);
          setExistingImageUrl(existing.imageUrl ?? null);
          setExistingImagePath(existing.imagePath ?? null);
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [isEdit, itemId]);

  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") return <Redirect href="/(tabs)/home" />;

  const previewUri =
    localImageUri ?? (!removeExistingImage ? existingImageUrl : null);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/store" as never);
  };

  const handlePickGallery = async () => {
    const res = await pickImageFromGallery();
    if (res.permissionDenied) {
      showNotice(t("partImageOptional"), t("errGalleryPermission"), "warning");
      return;
    }
    if (res.uri) {
      setLocalImageUri(res.uri);
      setRemoveExistingImage(false);
    }
  };

  const handlePickCamera = async () => {
    const res = await pickImageFromCamera();
    if (res.permissionDenied) {
      showNotice(t("partImageOptional"), t("errCameraPermission"), "warning");
      return;
    }
    if (res.uri) {
      setLocalImageUri(res.uri);
      setRemoveExistingImage(false);
    }
  };

  const handleRemoveImage = () => {
    setLocalImageUri(null);
    if (existingImageUrl) {
      setRemoveExistingImage(true);
    }
  };

  const handleSave = async () => {
    if (!itemName.trim()) {
      showNotice(t("tabStore"), t("errRequiredField"), "warning");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        itemName,
        category,
        unit,
        minStockAlert: Number(minStockAlert) || 0,
        notes,
        status,
        localImageUri,
        removeExistingImage,
        existingImageUrl,
        existingImagePath,
      };
      if (isEdit && itemId) {
        await updateInventoryItem(itemId, payload, session);
      } else {
        await createInventoryItem(payload, session);
      }
      showNotice(t("tabStore"), t("savedSuccessfully"), "success");
      handleBack();
    } catch (err) {
      const key =
        err instanceof InventoryServiceError
          ? err.translationKey
          : "errNetworkLogin";
      showNotice(t("tabStore"), t(key), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppScreen>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>
          {isEdit ? t("editPart") : t("addPart")}
        </Text>
      </View>

      {loading ? (
        <AppCard>
          <ActivityIndicator
            color={colors.primary}
            style={{ marginVertical: 20 }}
          />
        </AppCard>
      ) : (
        <AppCard>
          {/* Part Photo Picker */}
          <Text style={[styles.label, { color: colors.text }]}>
            {t("partImageOptional")}
          </Text>
          <View style={styles.photoRow}>
            <View
              style={[
                styles.photoBox,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            >
              {previewUri ? (
                <Image
                  source={{ uri: previewUri }}
                  style={styles.photoImg}
                  contentFit="cover"
                />
              ) : (
                <Ionicons
                  name="image-outline"
                  size={30}
                  color={colors.textMuted}
                />
              )}
            </View>

            <View style={{ flex: 1, gap: 8 }}>
              <View style={styles.photoBtnRow}>
                {Platform.OS !== "web" ? (
                  <Pressable
                    onPress={() => void handlePickCamera()}
                    style={[
                      styles.photoBtn,
                      { backgroundColor: colors.primarySoft },
                    ]}
                  >
                    <Ionicons
                      name="camera-outline"
                      size={16}
                      color={colors.primary}
                    />
                    <Text
                      style={[styles.photoBtnText, { color: colors.primary }]}
                    >
                      {t("takePhoto")}
                    </Text>
                  </Pressable>
                ) : null}

                <Pressable
                  onPress={() => void handlePickGallery()}
                  style={[
                    styles.photoBtn,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Ionicons
                    name="images-outline"
                    size={16}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.photoBtnText, { color: colors.primary }]}
                  >
                    {previewUri ? t("changePhoto") : t("chooseGallery")}
                  </Text>
                </Pressable>
              </View>

              {previewUri ? (
                <Pressable
                  onPress={handleRemoveImage}
                  style={[
                    styles.photoBtn,
                    {
                      backgroundColor: colors.dangerSoft,
                      alignSelf: "flex-start",
                    },
                  ]}
                >
                  <Ionicons
                    name="trash-outline"
                    size={15}
                    color={colors.danger}
                  />
                  <Text style={[styles.photoBtnText, { color: colors.danger }]}>
                    {t("removePhoto")}
                  </Text>
                </Pressable>
              ) : (
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {t("noPhotoSelected")}
                </Text>
              )}
            </View>
          </View>

          <AppInput
            label={t("partName")}
            value={itemName}
            onChangeText={setItemName}
            placeholder={t("partNamePlaceholder")}
          />

          <Text style={[styles.label, { color: colors.text }]}>
            {t("category")}
          </Text>
          <View style={styles.chipsRow}>
            {DEFAULT_INVENTORY_CATEGORIES.map((cat) => (
              <SelectChip
                key={cat}
                label={cat}
                selected={category === cat}
                onPress={() => setCategory(cat)}
              />
            ))}
          </View>

          <AppInput
            label={t("customCategoryPlaceholder")}
            value={category}
            onChangeText={setCategory}
            placeholder="e.g. Filter, Membrane, Chemical"
          />

          <Text style={[styles.label, { color: colors.text }]}>
            {t("unitLabel")}
          </Text>
          <View style={styles.chipsRow}>
            {INVENTORY_UNITS.map((u) => (
              <SelectChip
                key={u}
                label={u}
                selected={unit === u}
                onPress={() => setUnit(u)}
              />
            ))}
          </View>

          <AppInput
            label={t("minStockAlert")}
            value={minStockAlert}
            onChangeText={(v) => setMinStockAlert(v.replace(/\D/g, ""))}
            keyboardType="number-pad"
            placeholder="5"
          />

          <AppInput
            label={t("notesOptional")}
            value={notes}
            onChangeText={setNotes}
            placeholder={t("notesPlaceholder")}
          />

          <Text style={[styles.label, { color: colors.text }]}>Status</Text>
          <View style={styles.chipsRow}>
            <SelectChip
              label={t("active")}
              selected={status === "active"}
              onPress={() => setStatus("active")}
            />
            <SelectChip
              label={t("inactive")}
              selected={status === "inactive"}
              onPress={() => setStatus("inactive")}
            />
          </View>

          {!isEdit ? (
            <View
              style={[styles.noteBox, { backgroundColor: colors.primarySoft }]}
            >
              <Text
                style={{
                  color: colors.primary,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                {t("initialStockZeroNote")}
              </Text>
            </View>
          ) : null}

          <AppButton label={t("save")} onPress={handleSave} loading={saving} />
        </AppCard>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  backBtn: { padding: 6 },
  title: { fontSize: 22, fontWeight: "800" },
  label: { fontSize: 13, fontWeight: "700", marginBottom: 8 },
  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 16,
  },
  photoBox: {
    width: 84,
    height: 84,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  photoImg: { width: "100%", height: "100%" },
  photoBtnRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  photoBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  photoBtnText: { fontSize: 12, fontWeight: "700" },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  noteBox: {
    padding: 10,
    borderRadius: 10,
    marginBottom: 14,
  },
});
