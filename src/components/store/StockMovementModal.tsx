import { AppButton, SelectChip } from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    InventoryServiceError,
    recordManualStockMovement,
} from "@/services/inventoryService";
import { InventoryItem, Plant } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

export type MovementModalMode = "in" | "out";
type OutType = "OUT" | "DAMAGED" | "ADJUST";

interface StockMovementModalProps {
  visible: boolean;
  item: InventoryItem | null;
  mode: MovementModalMode;
  plants: Plant[];
  onClose: () => void;
  onSuccess: (updatedStock: number) => void;
}

export function StockMovementModal({
  visible,
  item,
  mode,
  plants,
  onClose,
  onSuccess,
}: StockMovementModalProps) {
  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [outType, setOutType] = useState<OutType>("OUT");
  const [valueText, setValueText] = useState("");
  const [selectedPlantId, setSelectedPlantId] = useState("");
  const [remarks, setRemarks] = useState("");
  const [saving, setSaving] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (visible && item) {
      setOutType("OUT");
      setValueText("");
      setSelectedPlantId("");
      setRemarks("");
      setErrorText(null);
    }
  }, [visible, item, mode]);

  if (!item || !session) return null;

  const activeType = mode === "in" ? "IN" : outType;
  const parsedNum = Number(valueText);
  const hasValidNum = valueText.trim() !== "" && Number.isFinite(parsedNum);

  const previewStock = !hasValidNum
    ? item.currentStock
    : activeType === "IN"
      ? item.currentStock + parsedNum
      : activeType === "ADJUST"
        ? parsedNum
        : item.currentStock - parsedNum;

  const handleSubmit = async () => {
    setErrorText(null);
    if (!hasValidNum) {
      setErrorText(t("errInvalidQuantity"));
      return;
    }

    const chosenPlant = plants.find((p) => p.plantId === selectedPlantId);

    setSaving(true);
    try {
      const result = await recordManualStockMovement(
        {
          itemId: item.itemId,
          type: activeType,
          quantity: activeType === "ADJUST" ? undefined : parsedNum,
          newActualStock: activeType === "ADJUST" ? parsedNum : undefined,
          plantId: activeType === "OUT" ? chosenPlant?.plantId : undefined,
          plantName: activeType === "OUT" ? chosenPlant?.plantName : undefined,
          remarks,
        },
        session,
      );
      onClose();
      onSuccess(result.newStock);
      showNotice(
        item.itemName,
        `${t("stockUpdatedMsg")}\n${result.previousStock} → ${result.newStock} ${item.unit}`,
        "success",
      );
    } catch (err) {
      if (err instanceof InventoryServiceError) {
        setErrorText(t(err.translationKey));
      } else {
        setErrorText(t("errNetworkLogin"));
      }
    } finally {
      setSaving(false);
    }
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
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>
              {mode === "in" ? t("stockInTitle") : t("stockOutTitle")}
            </Text>
            <Pressable onPress={onClose} style={{ padding: 4 }}>
              <Ionicons name="close" size={22} color={colors.textMuted} />
            </Pressable>
          </View>

          <Text style={[styles.itemName, { color: colors.primary }]}>
            {item.itemName}
          </Text>
          <Text style={[styles.stockInfo, { color: colors.textMuted }]}>
            {t("currentStock")}: {item.currentStock} {item.unit}
            {hasValidNum ? `  →  ${previewStock} ${item.unit}` : ""}
          </Text>

          {mode === "out" ? (
            <View style={{ marginBottom: 12 }}>
              <Text style={[styles.label, { color: colors.text }]}>
                {t("movementType")}
              </Text>
              <View style={styles.chipRow}>
                <SelectChip
                  label={t("typeOut")}
                  selected={outType === "OUT"}
                  onPress={() => {
                    setOutType("OUT");
                    setValueText("");
                    setErrorText(null);
                  }}
                />
                <SelectChip
                  label={t("typeDamaged")}
                  selected={outType === "DAMAGED"}
                  onPress={() => {
                    setOutType("DAMAGED");
                    setValueText("");
                    setErrorText(null);
                  }}
                />
                <SelectChip
                  label={t("typeAdjust")}
                  selected={outType === "ADJUST"}
                  onPress={() => {
                    setOutType("ADJUST");
                    setValueText(String(item.currentStock));
                    setErrorText(null);
                  }}
                />
              </View>
            </View>
          ) : null}

          <Text style={[styles.label, { color: colors.text }]}>
            {activeType === "ADJUST"
              ? `${t("newActualCount")} (${item.unit})`
              : `${t("quantityLabel")} (${item.unit})`}
          </Text>
          <TextInput
            value={valueText}
            onChangeText={(v) => {
              setValueText(v.replace(/[^0-9.]/g, ""));
              setErrorText(null);
            }}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          {/* Optional Plant Tag for Stock OUT */}
          {activeType === "OUT" && plants.length > 0 ? (
            <View style={{ marginTop: 12 }}>
              <Text style={[styles.label, { color: colors.text }]}>
                {t("selectPlantOptional")}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
              >
                <SelectChip
                  label={t("noPlantLink")}
                  selected={selectedPlantId === ""}
                  onPress={() => setSelectedPlantId("")}
                />
                {plants.map((p) => (
                  <SelectChip
                    key={p.plantId}
                    label={p.plantName}
                    selected={selectedPlantId === p.plantId}
                    onPress={() => setSelectedPlantId(p.plantId)}
                  />
                ))}
              </ScrollView>
            </View>
          ) : null}

          <Text style={[styles.label, { color: colors.text, marginTop: 12 }]}>
            {t("remarksOptional")}
          </Text>
          <TextInput
            value={remarks}
            onChangeText={setRemarks}
            placeholder={t("remarksPlaceholder")}
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.border,
                color: colors.text,
              },
            ]}
          />

          {errorText ? (
            <View
              style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}
            >
              <Text
                style={{
                  color: colors.danger,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                {errorText}
              </Text>
            </View>
          ) : null}

          <View style={{ marginTop: 16 }}>
            <AppButton
              label={t("updateStock")}
              variant={activeType === "IN" ? "primary" : "danger"}
              onPress={handleSubmit}
              loading={saving}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(8, 19, 30, 0.58)",
    justifyContent: "center",
    padding: 18,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 18,
    maxWidth: 460,
    width: "100%",
    alignSelf: "center",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  title: { fontSize: 18, fontWeight: "800" },
  itemName: { fontSize: 15, fontWeight: "800", marginTop: 2 },
  stockInfo: {
    fontSize: 13,
    fontWeight: "600",
    marginTop: 2,
    marginBottom: 14,
  },
  label: { fontSize: 13, fontWeight: "700", marginBottom: 6 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  errorBox: { padding: 10, borderRadius: 10, marginTop: 12 },
});
