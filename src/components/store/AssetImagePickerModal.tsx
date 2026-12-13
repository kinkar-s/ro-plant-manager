import {
    BUNDLED_PART_IMAGES,
    BundledAssetImage,
} from "@/constants/partAssetImages";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useMemo, useState } from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

interface AssetImagePickerModalProps {
  visible: boolean;
  selectedPath?: string | null;
  onClose: () => void;
  onSelect: (asset: BundledAssetImage) => void;
}

export function AssetImagePickerModal({
  visible,
  selectedPath,
  onClose,
  onSelect,
}: AssetImagePickerModalProps) {
  const { colors } = useAppTheme();
  const { t } = useI18n();
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return BUNDLED_PART_IMAGES;
    return BUNDLED_PART_IMAGES.filter(
      (img) =>
        img.label.toLowerCase().includes(q) ||
        img.fileName.toLowerCase().includes(q) ||
        img.path.toLowerCase().includes(q),
    );
  }, [search]);

  const handlePick = (img: BundledAssetImage) => {
    setSearch("");
    onSelect(img);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.text }]}>
                {t("appAssetsTitle")} ({BUNDLED_PART_IMAGES.length})
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 11.5 }}>
                assets/images/
              </Text>
            </View>
            <Pressable onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>

          {/* Search */}
          {BUNDLED_PART_IMAGES.length > 0 ? (
            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="search-outline"
                size={17}
                color={colors.textMuted}
              />
              <TextInput
                value={search}
                onChangeText={setSearch}
                placeholder={t("search")}
                placeholderTextColor={colors.textMuted}
                style={[styles.searchInput, { color: colors.text }]}
              />
              {search ? (
                <Pressable onPress={() => setSearch("")}>
                  <Ionicons
                    name="close-circle"
                    size={17}
                    color={colors.textMuted}
                  />
                </Pressable>
              ) : null}
            </View>
          ) : null}

          {/* Visual Gallery Grid */}
          <ScrollView
            style={{ maxHeight: 420 }}
            contentContainerStyle={styles.grid}
            showsVerticalScrollIndicator={false}
          >
            {filtered.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons
                  name="images-outline"
                  size={34}
                  color={colors.textMuted}
                />
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: 13,
                    textAlign: "center",
                    lineHeight: 19,
                    marginTop: 8,
                  }}
                >
                  {t("noAppAssetsFound")}
                </Text>
              </View>
            ) : (
              filtered.map((img) => {
                const isSelected = selectedPath === img.path;
                return (
                  <Pressable
                    key={img.path}
                    onPress={() => handlePick(img)}
                    style={[
                      styles.tile,
                      {
                        backgroundColor: isSelected
                          ? colors.primarySoft
                          : colors.surfaceMuted,
                        borderColor: isSelected
                          ? colors.primary
                          : colors.border,
                        borderWidth: isSelected ? 2 : 1,
                      },
                    ]}
                  >
                    <View style={styles.thumbWrap}>
                      <Image
                        source={img.source}
                        style={styles.thumb}
                        contentFit="cover"
                      />
                      {isSelected ? (
                        <View
                          style={[
                            styles.checkBadge,
                            { backgroundColor: colors.primary },
                          ]}
                        >
                          <Ionicons
                            name="checkmark"
                            size={13}
                            color="#FFFFFF"
                          />
                        </View>
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.tileLabel,
                        { color: isSelected ? colors.primary : colors.text },
                      ]}
                      numberOfLines={2}
                    >
                      {img.label}
                    </Text>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(8, 19, 30, 0.6)",
    justifyContent: "center",
    padding: 16,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    width: "100%",
    maxWidth: 520,
    alignSelf: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 12,
  },
  title: { fontSize: 17, fontWeight: "800" },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 14 },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    paddingBottom: 6,
  },
  emptyBox: {
    width: "100%",
    alignItems: "center",
    paddingVertical: 28,
    paddingHorizontal: 14,
  },
  tile: {
    width: "31%",
    borderRadius: 12,
    padding: 6,
  },
  thumbWrap: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 8,
    overflow: "hidden",
    position: "relative",
  },
  thumb: { width: "100%", height: "100%" },
  checkBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: {
    fontSize: 11,
    fontWeight: "700",
    marginTop: 6,
    textAlign: "center",
  },
});
