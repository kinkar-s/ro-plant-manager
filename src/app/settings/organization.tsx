import { AssetImagePickerModal } from "@/components/store/AssetImagePickerModal";
import {
    AppButton,
    AppCard,
    AppInput,
    AppScreen,
    SelectChip,
} from "@/components/ui/BaseUI";
import {
    isBundledAssetPath,
    resolvePartImageSource,
} from "@/constants/partAssetImages";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    ImageProcessError,
    pickImageFromCamera,
    pickImageFromGallery,
    prepareSmallImageDataUri,
} from "@/services/imageService";
import {
    getOrganizationSettings,
    saveOrganizationSettings,
} from "@/services/orgSettingsService";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Redirect, router } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function OrganizationSettingsScreen() {
  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [organizationName, setOrganizationName] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [enableMaintenancePhotos, setEnableMaintenancePhotos] = useState(true);
  const [enableAdhocExpenses, setEnableAdhocExpenses] = useState(true);
  const [assetModalOpen, setAssetModalOpen] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const org = await getOrganizationSettings();
        setOrganizationName(org.organizationName);
        setContactNumber(org.contactNumber ?? "");
        setAddress(org.address ?? "");
        setLogoUrl(org.logoUrl ?? null);
        setEnableMaintenancePhotos(org.enableMaintenancePhotos);
        setEnableAdhocExpenses(org.enableAdhocExpenses);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") return <Redirect href="/(tabs)/home" />;

  const logoSource = resolvePartImageSource(logoUrl);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/reports" as never);
  };

  const handlePickLogo = async (source: "camera" | "gallery") => {
    const res =
      source === "camera"
        ? await pickImageFromCamera()
        : await pickImageFromGallery();

    if (res.permissionDenied) {
      showNotice(
        t("orgLogoOptional"),
        source === "camera"
          ? t("errCameraPermission")
          : t("errGalleryPermission"),
        "warning",
      );
      return;
    }
    if (!res.uri) return;

    try {
      const dataUri = await prepareSmallImageDataUri(res.uri);
      setLogoUrl(dataUri);
    } catch (err) {
      const msg =
        err instanceof ImageProcessError && err.code === "too_large"
          ? t("errImageTooLarge")
          : t("errImageProcess");
      showNotice(t("orgLogoOptional"), msg, "error");
    }
  };

  const handleSave = async () => {
    if (!organizationName.trim()) {
      showNotice(t("orgSettingsTitle"), t("errRequiredField"), "warning");
      return;
    }
    setSaving(true);
    try {
      await saveOrganizationSettings(
        {
          organizationName,
          contactNumber,
          address,
          logoUrl,
          enableMaintenancePhotos,
          enableAdhocExpenses,
        },
        session,
      );
      showNotice(t("orgSettingsTitle"), t("orgSettingsSaved"), "success");
      handleBack();
    } catch {
      showNotice(t("orgSettingsTitle"), t("errNetworkLogin"), "error");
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
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t("orgSettingsTitle")}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            {t("orgSettingsSubtitle")}
          </Text>
        </View>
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
          {/* Logo Picker */}
          <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
            {t("orgLogoOptional")}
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
              {logoSource ? (
                <Image
                  source={logoSource}
                  style={styles.photoImg}
                  contentFit="cover"
                />
              ) : (
                <Ionicons
                  name="business-outline"
                  size={28}
                  color={colors.textMuted}
                />
              )}
            </View>

            <View style={{ flex: 1, gap: 8 }}>
              <View style={styles.photoBtnRow}>
                {Platform.OS !== "web" ? (
                  <Pressable
                    onPress={() => void handlePickLogo("camera")}
                    style={[
                      styles.photoBtn,
                      { backgroundColor: colors.primarySoft },
                    ]}
                  >
                    <Ionicons
                      name="camera-outline"
                      size={15}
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
                  onPress={() => void handlePickLogo("gallery")}
                  style={[
                    styles.photoBtn,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Ionicons
                    name="images-outline"
                    size={15}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.photoBtnText, { color: colors.primary }]}
                  >
                    {logoSource ? t("changePhoto") : t("chooseGallery")}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => setAssetModalOpen(true)}
                  style={[
                    styles.photoBtn,
                    { backgroundColor: colors.primarySoft },
                  ]}
                >
                  <Ionicons
                    name="folder-open-outline"
                    size={15}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.photoBtnText, { color: colors.primary }]}
                  >
                    {t("chooseAppAssets")}
                  </Text>
                </Pressable>
              </View>

              {logoUrl ? (
                <Pressable
                  onPress={() => setLogoUrl(null)}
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
                    size={14}
                    color={colors.danger}
                  />
                  <Text style={[styles.photoBtnText, { color: colors.danger }]}>
                    {t("removePhoto")}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>

          <AppInput
            label={t("orgNameLabel")}
            value={organizationName}
            onChangeText={setOrganizationName}
            placeholder={t("orgNamePlaceholder")}
          />

          <AppInput
            label={t("orgContactLabel")}
            value={contactNumber}
            onChangeText={(v) =>
              setContactNumber(v.replace(/[^0-9+\-\s]/g, ""))
            }
            placeholder="e.g. +91 98765 43210"
            keyboardType="phone-pad"
          />

          <AppInput
            label={t("orgAddressLabel")}
            value={address}
            onChangeText={setAddress}
            placeholder={t("orgAddressPlaceholder")}
            multiline
          />

          <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
            {t("enablePhotosLabel")}
          </Text>
          <View style={styles.chipsRow}>
            <SelectChip
              label={t("enabledText")}
              selected={enableMaintenancePhotos}
              onPress={() => setEnableMaintenancePhotos(true)}
            />
            <SelectChip
              label={t("disabledText")}
              selected={!enableMaintenancePhotos}
              onPress={() => setEnableMaintenancePhotos(false)}
            />
          </View>

          <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
            {t("enableExpensesLabel")}
          </Text>
          <View style={styles.chipsRow}>
            <SelectChip
              label={t("enabledText")}
              selected={enableAdhocExpenses}
              onPress={() => setEnableAdhocExpenses(true)}
            />
            <SelectChip
              label={t("disabledText")}
              selected={!enableAdhocExpenses}
              onPress={() => setEnableAdhocExpenses(false)}
            />
          </View>

          <AppButton label={t("save")} onPress={handleSave} loading={saving} />
        </AppCard>
      )}

      <AssetImagePickerModal
        visible={assetModalOpen}
        selectedPath={isBundledAssetPath(logoUrl) ? logoUrl : null}
        onClose={() => setAssetModalOpen(false)}
        onSelect={(asset) => setLogoUrl(asset.path)}
      />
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
  keyLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.55,
    marginBottom: 8,
  },
  photoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 16,
  },
  photoBox: {
    width: 78,
    height: 78,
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
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  photoBtnText: { fontSize: 12, fontWeight: "700" },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
});
