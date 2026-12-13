import {
    AppCard,
    CompactKpiCard,
    IconCircle,
    SelectChip,
    StatusPill,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { getAllPurchaseOrders } from "@/services/storeOrderService";
import { PurchaseOrder, PurchaseOrderStatus } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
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

type StatusFilter = "all" | PurchaseOrderStatus;

export default function OrderHistoryScreen() {
  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const loadOrders = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const list = await getAllPurchaseOrders();
        setOrders(list);
      } catch {
        showNotice(t("orderHistoryTitle"), t("errNetworkLogin"), "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [t],
  );

  useFocusEffect(
    useCallback(() => {
      if (session?.role === "worker") return;
      void loadOrders();
    }, [loadOrders, session?.role]),
  );

  const stats = useMemo(
    () => ({
      ordered: orders.filter((o) => o.status === "ordered").length,
      received: orders.filter((o) => o.status === "received").length,
    }),
    [orders],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.dealerName.toLowerCase().includes(q) ||
        o.createdByName.toLowerCase().includes(q) ||
        o.items.some((i) => i.itemName.toLowerCase().includes(q))
      );
    });
  }, [orders, search, statusFilter]);

  if (!session) return <Redirect href="/login" />;
  if (session.role === "worker") return <Redirect href="/(tabs)/home" />;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/store" as never);
  };

  const statusMeta = (status: PurchaseOrderStatus) => {
    if (status === "received") {
      return { label: t("statusReceived"), tone: "success" as const };
    }
    if (status === "cancelled") {
      return { label: t("statusCancelled"), tone: "danger" as const };
    }
    return { label: t("statusOrdered"), tone: "warning" as const };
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
            onRefresh={() => void loadOrders(true)}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("orderHistoryTitle")}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {t("orderHistorySubtitle")}
            </Text>
          </View>
          <IconCircle
            icon="add"
            variant="solid"
            size={42}
            onPress={() => router.push("/store/order-parts" as never)}
          />
        </View>

        {/* Compact Status KPIs */}
        <View style={styles.kpiRow}>
          <CompactKpiCard
            label={t("statusOrdered")}
            value={String(stats.ordered).padStart(2, "0")}
            icon="time-outline"
            accent="amber"
            onPress={() =>
              setStatusFilter(statusFilter === "ordered" ? "all" : "ordered")
            }
          />
          <CompactKpiCard
            label={t("statusReceived")}
            value={String(stats.received).padStart(2, "0")}
            icon="checkmark-done-outline"
            accent="emerald"
            onPress={() =>
              setStatusFilter(statusFilter === "received" ? "all" : "received")
            }
          />
        </View>

        {/* Search */}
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

        {/* Status Filter Chips */}
        <View style={styles.filterRow}>
          <SelectChip
            label={`${t("allUsers")} (${orders.length})`}
            selected={statusFilter === "all"}
            onPress={() => setStatusFilter("all")}
          />
          <SelectChip
            label={t("statusOrdered")}
            selected={statusFilter === "ordered"}
            onPress={() => setStatusFilter("ordered")}
          />
          <SelectChip
            label={t("statusReceived")}
            selected={statusFilter === "received"}
            onPress={() => setStatusFilter("received")}
          />
          <SelectChip
            label={t("statusCancelled")}
            selected={statusFilter === "cancelled"}
            onPress={() => setStatusFilter("cancelled")}
          />
        </View>

        {loading ? (
          <AppCard>
            <ActivityIndicator
              color={colors.primary}
              style={{ marginVertical: 20 }}
            />
          </AppCard>
        ) : filtered.length === 0 ? (
          <AppCard>
            <Text
              style={{
                color: colors.textMuted,
                textAlign: "center",
                paddingVertical: 16,
              }}
            >
              {t("noOrdersYet")}
            </Text>
          </AppCard>
        ) : (
          filtered.map((order) => {
            const meta = statusMeta(order.status);
            const partsPreview = order.items
              .slice(0, 2)
              .map((i) => `${i.itemName} (${i.orderQty})`)
              .join(", ");

            return (
              <Pressable
                key={order.orderId}
                onPress={() =>
                  router.push({
                    pathname: "/store/order-detail",
                    params: { orderId: order.orderId },
                  } as never)
                }
              >
                <AppCard style={styles.orderCard}>
                  <View style={styles.rowTop}>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[styles.orderCode, { color: colors.primary }]}
                      >
                        {order.orderCode} • {order.orderDate}
                      </Text>
                      <Text style={[styles.dealerText, { color: colors.text }]}>
                        {order.dealerName || t("orderPartsTitle")}
                      </Text>
                    </View>
                    <StatusPill label={meta.label} tone={meta.tone} />
                  </View>

                  <Text
                    style={{
                      color: colors.textMuted,
                      fontSize: 12.5,
                      marginTop: 6,
                    }}
                    numberOfLines={2}
                  >
                    {partsPreview}
                    {order.items.length > 2
                      ? ` +${order.items.length - 2} more`
                      : ""}
                  </Text>

                  <View
                    style={[
                      styles.footerRow,
                      { borderTopColor: colors.divider },
                    ]}
                  >
                    <Text
                      style={{
                        color: colors.text,
                        fontSize: 12,
                        fontWeight: "700",
                      }}
                    >
                      {order.totalItemsCount} {t("totalParts")} • Qty{" "}
                      {order.totalOrderQty}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: 11.5 }}>
                      {order.sharedVia.map((c) => c.toUpperCase()).join(" • ")}
                    </Text>
                  </View>
                </AppCard>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  backBtn: { padding: 6 },
  title: { fontSize: 21, fontWeight: "800" },
  kpiRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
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
  filterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 12,
  },
  orderCard: { padding: 14, marginBottom: 10 },
  rowTop: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  orderCode: { fontSize: 12.5, fontWeight: "800" },
  dealerText: { fontSize: 15.5, fontWeight: "800", marginTop: 2 },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    marginTop: 10,
    paddingTop: 8,
  },
});
