import {
  MovementModalMode,
  StockMovementModal,
} from "@/components/store/StockMovementModal";
import {
  AppCard,
  IconCircle,
  SelectChip,
  StatusPill,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { resolvePartImageSource } from "@/constants/partAssetImages";
import { getAllPlants } from "@/services/assetService";
import {
  getAllInventoryItems,
  getCachedActiveInventory,
} from "@/services/inventoryService";
import { InventoryItem, Plant } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import {
  Redirect,
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type StockFilter = "all" | "alert" | "low" | "out" | "inactive";

export default function StoreHubScreen() {
  const { session, isOnline } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const isAdmin = session?.role === "admin";
  const canManageStock =
    session?.role === "admin" || session?.role === "store_manager";

  const [items, setItems] = useState<InventoryItem[]>([]);
  const [plants, setPlants] = useState<Plant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Quick Stock Movement Modal state
  const [modalItem, setModalItem] = useState<InventoryItem | null>(null);
  const [modalMode, setModalMode] = useState<MovementModalMode>("in");
  const { filter } = useLocalSearchParams<{ filter?: string }>();

  useEffect(() => {
    if (filter === "alert" || filter === "low" || filter === "out") {
      setStockFilter(filter);
    }
  }, [filter]);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!session) return;
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        if (!isOnline) {
          const cached = await getCachedActiveInventory();
          setItems(cached);
          return;
        }
        const [itemList, plantList] = await Promise.all([
          getAllInventoryItems(),
          canManageStock ? getAllPlants() : Promise.resolve([]),
        ]);
        setItems(
          isAdmin ? itemList : itemList.filter((i) => i.status === "active"),
        );
        setPlants(plantList.filter((p) => p.status === "active"));
      } catch {
        const cached = await getCachedActiveInventory();
        setItems(cached);
        showNotice(t("tabStore"), t("errNetworkLogin"), "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [session, isAdmin, canManageStock, isOnline, t],
  );

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData]),
  );

  const stats = useMemo(() => {
    const active = items.filter((i) => i.status === "active");
    return {
      total: active.length,
      low: active.filter(
        (i) => i.currentStock > 0 && i.currentStock <= i.minStockAlert,
      ).length,
      out: active.filter((i) => i.currentStock === 0).length,
    };
  }, [items]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      if (i.category) set.add(i.category);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (stockFilter === "inactive") {
        if (item.status !== "inactive") return false;
      } else {
        if (item.status !== "active") return false;
        if (
          stockFilter === "low" &&
          !(item.currentStock > 0 && item.currentStock <= item.minStockAlert)
        ) {
          return false;
        }
        if (
          stockFilter === "alert" &&
          !(item.currentStock <= item.minStockAlert)
        ) {
          return false;
        }
        if (stockFilter === "out" && item.currentStock !== 0) {
          return false;
        }
      }

      if (categoryFilter !== "all" && item.category !== categoryFilter) {
        return false;
      }

      if (!q) return true;
      return (
        item.itemName.toLowerCase().includes(q) ||
        (item.category ?? "").toLowerCase().includes(q) ||
        (item.notes ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, stockFilter, categoryFilter]);

  if (!session) return <Redirect href="/login" />;

  const openMovement = (item: InventoryItem, mode: MovementModalMode) => {
    setModalItem(item);
    setModalMode(mode);
  };

  const stockBadge = (item: InventoryItem) => {
    if (item.status === "inactive") {
      return { label: t("inactive"), tone: "neutral" as const };
    }
    if (item.currentStock === 0) {
      return { label: t("outOfStock"), tone: "danger" as const };
    }
    if (item.currentStock <= item.minStockAlert) {
      return { label: t("lowStock"), tone: "warning" as const };
    }
    return { label: t("inStock"), tone: "success" as const };
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadData(true)}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("tabStore")}
            </Text>
            <Text style={[styles.sub, { color: colors.textMuted }]}>
              {t("storeSubtitle")}
            </Text>
          </View>

          <View
            style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
          >
            {canManageStock ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("orderPartsBtn")}
                onPress={() => router.push("/store/order-parts" as never)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 6,
                  backgroundColor: colors.primarySoft,
                  paddingHorizontal: 12,
                  height: 44,
                  borderRadius: 22,
                }}
              >
                <Ionicons
                  name="cart-outline"
                  size={18}
                  color={colors.primary}
                />
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: 13,
                    fontWeight: "800",
                  }}
                >
                  {t("orderPartsBtn")}
                </Text>
              </Pressable>
            ) : null}

            {canManageStock ? (
              <IconCircle
                icon="receipt-outline"
                variant="soft"
                size={44}
                onPress={() => router.push("/store/order-history" as never)}
              />
            ) : null}

            {isAdmin ? (
              <IconCircle
                icon="add"
                variant="solid"
                size={44}
                onPress={() => router.push("/store/item-form" as never)}
              />
            ) : null}
          </View>
        </View>

        {/* 3-Card Summary KPI Strip (0 Extra Reads) */}
        <View style={styles.kpiRow}>
          <Pressable onPress={() => setStockFilter("all")} style={{ flex: 1 }}>
            <AppCard style={styles.kpiCard}>
              <Text style={[styles.kpiVal, { color: colors.primary }]}>
                {String(stats.total).padStart(2, "0")}
              </Text>
              <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>
                {t("totalParts")}
              </Text>
            </AppCard>
          </Pressable>

          <Pressable
            onPress={() =>
              setStockFilter(stockFilter === "low" ? "all" : "low")
            }
            style={{ flex: 1 }}
          >
            <AppCard style={styles.kpiCard}>
              <Text style={[styles.kpiVal, { color: colors.warning }]}>
                {String(stats.low).padStart(2, "0")}
              </Text>
              <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>
                {t("lowStock")}
              </Text>
            </AppCard>
          </Pressable>

          <Pressable
            onPress={() =>
              setStockFilter(stockFilter === "out" ? "all" : "out")
            }
            style={{ flex: 1 }}
          >
            <AppCard style={styles.kpiCard}>
              <Text style={[styles.kpiVal, { color: colors.danger }]}>
                {String(stats.out).padStart(2, "0")}
              </Text>
              <Text style={[styles.kpiLbl, { color: colors.textMuted }]}>
                {t("outOfStock")}
              </Text>
            </AppCard>
          </Pressable>
        </View>

        {/* Search Input */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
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
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
          ) : null}
        </View>

        {/* Stock & Category Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <SelectChip
            label={t("allUsers")}
            selected={stockFilter === "all" && categoryFilter === "all"}
            onPress={() => {
              setStockFilter("all");
              setCategoryFilter("all");
            }}
          />
          <SelectChip
            label={t("lowStock")}
            selected={stockFilter === "low"}
            onPress={() =>
              setStockFilter(stockFilter === "low" ? "all" : "low")
            }
          />
          <SelectChip
            label={t("outOfStock")}
            selected={stockFilter === "out"}
            onPress={() =>
              setStockFilter(stockFilter === "out" ? "all" : "out")
            }
          />
          {isAdmin ? (
            <SelectChip
              label={t("inactive")}
              selected={stockFilter === "inactive"}
              onPress={() =>
                setStockFilter(stockFilter === "inactive" ? "all" : "inactive")
              }
            />
          ) : null}
          {categories.map((cat) => (
            <SelectChip
              key={cat}
              label={cat}
              selected={categoryFilter === cat}
              onPress={() =>
                setCategoryFilter(categoryFilter === cat ? "all" : cat)
              }
            />
          ))}
        </ScrollView>

        {/* Parts List */}
        {loading ? (
          <AppCard>
            <ActivityIndicator
              color={colors.primary}
              style={{ marginVertical: 20 }}
            />
          </AppCard>
        ) : filteredItems.length === 0 ? (
          <AppCard>
            <Text
              style={{
                color: colors.textMuted,
                textAlign: "center",
                paddingVertical: 16,
              }}
            >
              {t("noPartsYet")}
            </Text>
          </AppCard>
        ) : (
          filteredItems.map((item) => {
            const badge = stockBadge(item);
            const imgSource = resolvePartImageSource(item.imageUrl);
            return (
              <AppCard key={item.itemId} style={styles.itemCard}>
                <Pressable
                  onPress={() => router.push(`/store/${item.itemId}` as never)}
                  style={styles.itemTop}
                >
                  {imgSource ? (
                    <Image
                      source={imgSource}
                      style={{
                        width: 48,
                        height: 48,
                        borderRadius: 12,
                        backgroundColor: colors.surfaceMuted,
                      }}
                      contentFit="cover"
                    />
                  ) : (
                    <IconCircle icon="cube-outline" variant="soft" size={48} />
                  )}
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.itemTitle, { color: colors.text }]}>
                      {item.itemName}
                    </Text>
                    <Text style={[styles.itemSub, { color: colors.textMuted }]}>
                      {item.category || "Other"} •{" "}
                      {item.plantScope ?? "Commercial"}
                      {item.isUnitDevice ? ` • ${t("roDeviceTag")}` : ""}
                    </Text>
                    <Text style={[styles.itemSub, { color: colors.textMuted }]}>
                      {t("minStockAlert")}: {item.minStockAlert} {item.unit}
                    </Text>
                    {item.notes ? (
                      <Text
                        style={[styles.itemSub, { color: colors.textMuted }]}
                        numberOfLines={1}
                      >
                        {item.notes}
                      </Text>
                    ) : null}
                  </View>

                  <View style={{ alignItems: "flex-end", gap: 4 }}>
                    <Text style={[styles.stockNum, { color: colors.text }]}>
                      {item.currentStock}{" "}
                      <Text style={{ fontSize: 12, color: colors.textMuted }}>
                        {item.unit}
                      </Text>
                    </Text>
                    <StatusPill label={badge.label} tone={badge.tone} />
                  </View>
                </Pressable>

                {/* Quick Actions: + Add Stock | - Issue | History */}
                <View
                  style={[styles.actionBar, { borderTopColor: colors.divider }]}
                >
                  {canManageStock && item.status === "active" ? (
                    <>
                      <Pressable
                        onPress={() => openMovement(item, "in")}
                        style={[
                          styles.pillAction,
                          { backgroundColor: colors.primarySoft },
                        ]}
                      >
                        <Text
                          style={{
                            color: colors.primary,
                            fontSize: 12,
                            fontWeight: "800",
                          }}
                        >
                          {t("addStockBtn")}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() => openMovement(item, "out")}
                        style={[
                          styles.pillAction,
                          { backgroundColor: colors.dangerSoft },
                        ]}
                      >
                        <Text
                          style={{
                            color: colors.danger,
                            fontSize: 12,
                            fontWeight: "800",
                          }}
                        >
                          {t("issueRemoveBtn")}
                        </Text>
                      </Pressable>
                    </>
                  ) : null}

                  <Pressable
                    onPress={() =>
                      router.push(`/store/${item.itemId}` as never)
                    }
                    style={styles.historyLink}
                  >
                    <Ionicons
                      name="time-outline"
                      size={16}
                      color={colors.textMuted}
                    />
                    <Text
                      style={{
                        color: colors.textMuted,
                        fontSize: 12,
                        fontWeight: "700",
                      }}
                    >
                      {t("actionStockHistory")}
                    </Text>
                  </Pressable>
                </View>
              </AppCard>
            );
          })
        )}
      </ScrollView>

      <StockMovementModal
        visible={Boolean(modalItem)}
        item={modalItem}
        mode={modalMode}
        plants={plants}
        onClose={() => setModalItem(null)}
        onSuccess={(newStock) => {
          if (!modalItem) return;
          setItems((prev) =>
            prev.map((i) =>
              i.itemId === modalItem.itemId
                ? { ...i, currentStock: newStock }
                : i,
            ),
          );
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    gap: 10,
  },
  title: { fontSize: 22, fontWeight: "800" },
  sub: { fontSize: 12, marginTop: 2 },
  kpiRow: { flexDirection: "row", gap: 10, marginBottom: 12 },
  kpiCard: {
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginBottom: 0,
    alignItems: "center",
  },
  kpiVal: { fontSize: 22, fontWeight: "800", fontVariant: ["tabular-nums"] },
  kpiLbl: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
    textAlign: "center",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
    marginBottom: 10,
  },
  searchInput: { flex: 1, fontSize: 14 },
  chipsRow: { gap: 8, paddingBottom: 12 },
  itemCard: { padding: 14, marginBottom: 10 },
  itemTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  itemTitle: { fontSize: 15, fontWeight: "800" },
  itemSub: { fontSize: 12, marginTop: 2 },
  stockNum: { fontSize: 18, fontWeight: "800" },
  actionBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 10,
  },
  pillAction: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  historyLink: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
});
