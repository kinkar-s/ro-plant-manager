import {
    MovementModalMode,
    StockMovementModal,
} from "@/components/store/StockMovementModal";
import {
    AppButton,
    AppCard,
    AppScreen,
    HeroBanner,
    KeyValueRow,
    StatusPill,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { resolvePartImageSource } from "@/constants/partAssetImages";
import { getAllPlants } from "@/services/assetService";
import {
    getInventoryItemById,
    getStockHistoryByItem,
    getTimestampMillis,
} from "@/services/inventoryService";
import {
    InventoryItem,
    Plant,
    StockHistoryEntry,
    StockMovementType,
} from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import {
    Redirect,
    router,
    useFocusEffect,
    useLocalSearchParams,
} from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function InventoryItemDetailScreen() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const isAdmin = session?.role === "admin";
  const canManageStock =
    session?.role === "admin" || session?.role === "store_manager";

  const [loading, setLoading] = useState(true);
  const [item, setItem] = useState<InventoryItem | null>(null);
  const [history, setHistory] = useState<StockHistoryEntry[]>([]);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [modalMode, setModalMode] = useState<MovementModalMode | null>(null);
  const [zoomPhoto, setZoomPhoto] = useState(false);
  const partImgSource = resolvePartImageSource(item?.imageUrl);

  const loadDetail = useCallback(async () => {
    if (!itemId) return;
    setLoading(true);
    try {
      const [found, entries, plantList] = await Promise.all([
        getInventoryItemById(itemId),
        getStockHistoryByItem(itemId),
        canManageStock ? getAllPlants() : Promise.resolve([]),
      ]);
      setItem(found);
      setHistory(entries);
      setPlants(plantList.filter((p) => p.status === "active"));
    } catch {
      showNotice(t("partDetails"), t("errNetworkLogin"), "error");
    } finally {
      setLoading(false);
    }
  }, [itemId, canManageStock, t]);

  useFocusEffect(
    useCallback(() => {
      void loadDetail();
    }, [loadDetail]),
  );

  if (!session) return <Redirect href="/login" />;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/store" as never);
  };

  const formatDate = (entry: StockHistoryEntry) => {
    const ms = getTimestampMillis(entry.createdAt);
    if (!ms) return "";
    const d = new Date(ms);
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const movementLabel = (type: StockMovementType) => {
    switch (type) {
      case "IN":
        return { label: t("typeIn"), tone: "success" as const, sign: "+" };
      case "OUT":
        return { label: t("typeOut"), tone: "warning" as const, sign: "-" };
      case "USED":
        return { label: t("typeUsed"), tone: "neutral" as const, sign: "-" };
      case "DAMAGED":
        return { label: t("typeDamaged"), tone: "danger" as const, sign: "-" };
      case "ADJUST":
        return { label: t("typeAdjust"), tone: "warning" as const, sign: "±" };
    }
  };

  return (
    <AppScreen>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {item?.itemName ?? t("partDetails")}
        </Text>
        {isAdmin && item ? (
          <Pressable
            onPress={() =>
              router.push({
                pathname: "/store/item-form",
                params: { itemId: item.itemId },
              } as never)
            }
          >
            <Ionicons name="create-outline" size={22} color={colors.primary} />
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <AppCard>
          <ActivityIndicator
            color={colors.primary}
            style={{ marginVertical: 20 }}
          />
        </AppCard>
      ) : !item ? (
        <AppCard>
          <Text style={{ color: colors.textMuted }}>
            {t("errPartNotFound")}
          </Text>
        </AppCard>
      ) : (
        <>
          {partImgSource ? (
            <Pressable onPress={() => setZoomPhoto(true)}>
              <AppCard
                style={{ padding: 0, overflow: "hidden", marginBottom: 14 }}
              >
                <Image
                  source={partImgSource}
                  style={{ width: "100%", height: 190 }}
                  contentFit="cover"
                />
              </AppCard>
            </Pressable>
          ) : null}

          <HeroBanner
            eyebrow={(item.category || "Other").toUpperCase()}
            title={`${item.currentStock} ${item.unit}`}
            subtitle={`${t("minStockAlert")}: ${item.minStockAlert} ${item.unit}${
              item.notes ? ` • ${item.notes}` : ""
            }`}
          />

          {item.brandAndModel ||
          item.technicalSpecs ||
          item.workerPurposeNote ? (
            <AppCard>
              <KeyValueRow
                label={t("plantScopeLabel")}
                value={`${item.plantScope ?? "Commercial"}${
                  item.isUnitDevice ? ` • ${t("roDeviceTag")}` : ""
                }`}
              />
              {item.brandAndModel ? (
                <KeyValueRow
                  label={t("brandAndModelLabel")}
                  value={item.brandAndModel}
                />
              ) : null}
              {item.technicalSpecs ? (
                <KeyValueRow
                  label={t("technicalSpecsLabel")}
                  value={item.technicalSpecs}
                />
              ) : null}
              {item.workerPurposeNote ? (
                <KeyValueRow
                  label={t("workerPurposeLabel")}
                  value={item.workerPurposeNote}
                  showDivider={false}
                />
              ) : null}
            </AppCard>
          ) : null}

          {canManageStock && item.status === "active" ? (
            <View style={styles.btnRow}>
              <View style={{ flex: 1 }}>
                <AppButton
                  label={t("stockInTitle")}
                  onPress={() => setModalMode("in")}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  label={t("issueRemoveBtn")}
                  variant="danger"
                  onPress={() => setModalMode("out")}
                />
              </View>
            </View>
          ) : null}

          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t("actionStockHistory")} ({history.length})
          </Text>

          {history.length === 0 ? (
            <AppCard>
              <Text
                style={{
                  color: colors.textMuted,
                  textAlign: "center",
                  paddingVertical: 14,
                }}
              >
                {t("noHistoryYet")}
              </Text>
            </AppCard>
          ) : (
            history.map((entry) => {
              const meta = movementLabel(entry.type);
              return (
                <AppCard key={entry.historyId} style={styles.histCard}>
                  <View style={styles.histTop}>
                    <StatusPill label={meta.label} tone={meta.tone} />
                    <Text style={[styles.qtyText, { color: colors.text }]}>
                      {meta.sign}
                      {entry.quantity} {item.unit}
                    </Text>
                  </View>

                  <Text
                    style={{
                      color: colors.primary,
                      fontSize: 12,
                      fontWeight: "700",
                      marginTop: 6,
                    }}
                  >
                    {entry.previousStock} → {entry.newStock} {item.unit}
                  </Text>

                  {entry.plantName ? (
                    <Text
                      style={{
                        color: colors.text,
                        fontSize: 12,
                        fontWeight: "600",
                        marginTop: 4,
                      }}
                    >
                      {entry.plantName}
                      {entry.unitName ? ` • ${entry.unitName}` : ""}
                      {entry.deviceLabel ? ` • ${entry.deviceLabel}` : ""}
                    </Text>
                  ) : null}

                  {entry.remarks ? (
                    <Text
                      style={{
                        color: colors.textMuted,
                        fontSize: 12,
                        marginTop: 3,
                      }}
                    >
                      {entry.remarks}
                    </Text>
                  ) : null}

                  <Text
                    style={{
                      color: colors.textMuted,
                      fontSize: 11,
                      marginTop: 6,
                    }}
                  >
                    {t("byPerformer")}: {entry.performedByName} (
                    {entry.performedByRole.replace("_", " ")}) •{" "}
                    {formatDate(entry)}
                  </Text>
                </AppCard>
              );
            })
          )}
        </>
      )}

      <StockMovementModal
        visible={Boolean(modalMode)}
        item={item}
        mode={modalMode ?? "in"}
        plants={plants}
        onClose={() => setModalMode(null)}
        onSuccess={() => {
          void loadDetail();
        }}
      />
      <Modal
        visible={zoomPhoto && Boolean(partImgSource)}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomPhoto(false)}
      >
        <Pressable
          onPress={() => setZoomPhoto(false)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.9)",
            justifyContent: "center",
            alignItems: "center",
            padding: 16,
          }}
        >
          {partImgSource ? (
            <Image
              source={partImgSource}
              style={{ width: "100%", height: "75%" }}
              contentFit="contain"
            />
          ) : null}
        </Pressable>
      </Modal>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  backBtn: { padding: 6 },
  title: { flex: 1, fontSize: 20, fontWeight: "800" },
  btnRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: "800", marginBottom: 10 },
  histCard: { padding: 14, marginBottom: 10 },
  histTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  qtyText: { fontSize: 16, fontWeight: "800" },
});
