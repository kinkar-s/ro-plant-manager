import {
    AppButton,
    AppCard,
    AppInput,
    CompactKpiCard,
    IconCircle,
    SelectChip,
    StatusPill,
} from "@/components/ui/BaseUI";
import { resolvePartImageSource } from "@/constants/partAssetImages";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    getAllInventoryItems,
    getCachedActiveInventory,
} from "@/services/inventoryService";
import {
    DEFAULT_ORG_SETTINGS,
    getOrganizationSettings,
} from "@/services/orgSettingsService";
import {
    addShareChannelToOrder,
    createPurchaseOrder,
    generateOrderReference,
    shareStoreOrderPdf,
    shareStoreOrderViaEmail,
    shareStoreOrderViaWhatsApp,
    StoreOrderLine,
    StoreOrderPayload,
} from "@/services/storeOrderService";
import {
    InventoryItem,
    OrderShareChannel,
    OrganizationSettings,
    PurchaseOrder,
} from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { getLocalDateString } from "@/utils/roCalculations";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Redirect, router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type ListFilter = "all" | "low_out" | "selected";

export default function OrderPartsScreen() {
  const { session, isOnline } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [org, setOrg] = useState<OrganizationSettings>(DEFAULT_ORG_SETTINGS);

  const [search, setSearch] = useState("");
  const [listFilter, setListFilter] = useState<ListFilter>("all");
  const [orderQtyMap, setOrderQtyMap] = useState<Record<string, number>>({});

  // Optional Dealer & PDF Settings
  const [dealerName, setDealerName] = useState("");
  const [dealerPhone, setDealerPhone] = useState("");
  const [dealerEmail, setDealerEmail] = useState("");
  const [remarks, setRemarks] = useState("");
  const [includeCurrentStock, setIncludeCurrentStock] = useState(false);

  const [busyAction, setBusyAction] = useState<"pdf" | "wa" | "email" | null>(
    null,
  );
  const [savedOrder, setSavedOrder] = useState<PurchaseOrder | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [orgSettings, storeItems] = await Promise.all([
        getOrganizationSettings(),
        isOnline ? getAllInventoryItems() : getCachedActiveInventory(),
      ]);
      setOrg(orgSettings);
      setItems(storeItems.filter((i) => i.status === "active"));
    } catch {
      const cached = await getCachedActiveInventory();
      setItems(cached.filter((i) => i.status === "active"));
    } finally {
      setLoading(false);
    }
  }, [isOnline]);

  useFocusEffect(
    useCallback(() => {
      if (session?.role === "worker") return;
      void loadData();
    }, [loadData, session?.role]),
  );

  const selectedLines: StoreOrderLine[] = useMemo(() => {
    return items
      .filter((item) => (orderQtyMap[item.itemId] ?? 0) > 0)
      .map((item) => ({
        item,
        orderQty: orderQtyMap[item.itemId],
      }));
  }, [items, orderQtyMap]);

  const totalOrderQty = useMemo(
    () => selectedLines.reduce((sum, l) => sum + l.orderQty, 0),
    [selectedLines],
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (
        listFilter === "low_out" &&
        !(item.currentStock <= item.minStockAlert)
      ) {
        return false;
      }
      if (listFilter === "selected" && !(orderQtyMap[item.itemId] > 0)) {
        return false;
      }
      if (!q) return true;
      return (
        item.itemName.toLowerCase().includes(q) ||
        (item.category ?? "").toLowerCase().includes(q) ||
        (item.brandAndModel ?? "").toLowerCase().includes(q) ||
        (item.subType ?? "").toLowerCase().includes(q)
      );
    });
  }, [items, search, listFilter, orderQtyMap]);

  if (!session) return <Redirect href="/login" />;
  if (session.role === "worker") return <Redirect href="/(tabs)/home" />;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/store" as never);
  };

  const setItemQty = (itemId: string, qty: number) => {
    const safe = Math.max(0, Math.min(9999, Math.floor(qty)));
    setSavedOrder(null);
    setOrderQtyMap((prev) => {
      const next = { ...prev };
      if (safe <= 0) {
        delete next[itemId];
      } else {
        next[itemId] = safe;
      }
      return next;
    });
  };

  const handleAutoFillLowStock = () => {
    const lowItems = items.filter((i) => i.currentStock <= i.minStockAlert);
    if (lowItems.length === 0) {
      showNotice(t("orderPartsTitle"), t("errNoLowStockToFill"), "info");
      return;
    }

    setSavedOrder(null);
    setOrderQtyMap((prev) => {
      const next = { ...prev };
      for (const item of lowItems) {
        const suggested = Math.max(
          1,
          item.minStockAlert > 0
            ? item.minStockAlert * 2 - item.currentStock
            : 5,
        );
        next[item.itemId] = Math.max(prev[item.itemId] ?? 0, suggested);
      }
      return next;
    });
    setListFilter("selected");
  };

  const buildOrderPayload = (): StoreOrderPayload | null => {
    if (selectedLines.length === 0) {
      showNotice(t("orderPartsTitle"), t("errNoItemsSelected"), "warning");
      return null;
    }

    return {
      orderRef: generateOrderReference(),
      orderDate: getLocalDateString(),
      preparedByName: session.fullName,
      dealerName: dealerName.trim(),
      dealerPhone: dealerPhone.trim(),
      dealerEmail: dealerEmail.trim(),
      remarks: remarks.trim(),
      includeCurrentStock,
      lines: selectedLines,
    };
  };

  const ensureOrderSaved = async (
    basePayload: StoreOrderPayload,
    channel: OrderShareChannel,
  ): Promise<StoreOrderPayload> => {
    if (!isOnline || !session) return basePayload;

    if (savedOrder) {
      try {
        await addShareChannelToOrder(savedOrder.orderId, channel);
      } catch {
        showNotice(t("orderPartsTitle"), t("errNetworkLogin"), "warning");
      }
      return { ...basePayload, orderRef: savedOrder.orderCode };
    }

    try {
      const created = await createPurchaseOrder(basePayload, channel, session);
      setSavedOrder(created);
      return { ...basePayload, orderRef: created.orderCode };
    } catch {
      showNotice(t("orderPartsTitle"), t("errNetworkLogin"), "warning");
      return basePayload;
    }
  };

  const handleSharePdf = async () => {
    const payload = buildOrderPayload();
    if (!payload) return;

    setBusyAction("pdf");
    try {
      const finalPayload = await ensureOrderSaved(payload, "pdf");
      await shareStoreOrderPdf(finalPayload, org);
      showNotice(t("orderPartsTitle"), t("orderPdfReadyMsg"), "success");
    } catch {
      showNotice(t("orderPartsTitle"), t("errExportFailed"), "error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleShareWhatsApp = async () => {
    const payload = buildOrderPayload();
    if (!payload) return;

    setBusyAction("wa");
    try {
      const finalPayload = await ensureOrderSaved(payload, "whatsapp");
      const res = await shareStoreOrderViaWhatsApp(finalPayload, org);
      if (res === "copied") {
        showNotice(t("sendWhatsAppTextBtn"), t("whatsappCopiedMsg"), "success");
      }
    } catch {
      showNotice(t("sendWhatsAppTextBtn"), t("errExportFailed"), "error");
    } finally {
      setBusyAction(null);
    }
  };

  const handleShareEmail = async () => {
    const payload = buildOrderPayload();
    if (!payload) return;

    setBusyAction("email");
    try {
      const finalPayload = await ensureOrderSaved(payload, "email");
      const res = await shareStoreOrderViaEmail(finalPayload, org);
      showNotice(
        t("sendEmailOrderBtn"),
        res === "email" ? t("orderEmailOpenedMsg") : t("orderEmailCopiedMsg"),
        "success",
      );
    } catch {
      showNotice(t("sendEmailOrderBtn"), t("errExportFailed"), "error");
    } finally {
      setBusyAction(null);
    }
  };

  const stockTone = (item: InventoryItem) =>
    item.currentStock === 0
      ? "danger"
      : item.currentStock <= item.minStockAlert
        ? "warning"
        : "success";

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("orderPartsTitle")}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {t("orderPartsSubtitle")}
            </Text>
          </View>
          <IconCircle
            icon="receipt-outline"
            variant="soft"
            size={42}
            onPress={() => router.push("/store/order-history" as never)}
          />
        </View>

        {/* Compact Selection Summary KPIs */}
        <View style={styles.kpiRow}>
          <CompactKpiCard
            label={t("selectedItemsCount")}
            value={String(selectedLines.length).padStart(2, "0")}
            icon="cart-outline"
            accent="blue"
            onPress={() =>
              setListFilter(listFilter === "selected" ? "all" : "selected")
            }
          />
          <CompactKpiCard
            label={t("totalOrderQty")}
            value={String(totalOrderQty).padStart(2, "0")}
            icon="layers-outline"
            accent="emerald"
          />
        </View>

        {/* Quick Helpers: Auto-Fill Low Stock + Clear */}
        <View style={styles.helperRow}>
          <Pressable
            onPress={handleAutoFillLowStock}
            style={[
              styles.helperBtn,
              { backgroundColor: colors.primarySoft, flex: 1 },
            ]}
          >
            <Ionicons name="flash-outline" size={16} color={colors.primary} />
            <Text
              style={{
                color: colors.primary,
                fontSize: 12.5,
                fontWeight: "800",
              }}
            >
              {t("autoFillLowStock")}
            </Text>
          </Pressable>

          {selectedLines.length > 0 ? (
            <Pressable
              onPress={() => {
                setSavedOrder(null);
                setOrderQtyMap({});
              }}
              style={[styles.helperBtn, { backgroundColor: colors.dangerSoft }]}
            >
              <Ionicons name="trash-outline" size={15} color={colors.danger} />
              <Text
                style={{
                  color: colors.danger,
                  fontSize: 12.5,
                  fontWeight: "800",
                }}
              >
                {t("clearOrder")}
              </Text>
            </Pressable>
          ) : null}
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

        {/* Filter Chips */}
        <View style={styles.filterRow}>
          <SelectChip
            label={`${t("allUsers")} (${items.length})`}
            selected={listFilter === "all"}
            onPress={() => setListFilter("all")}
          />
          <SelectChip
            label={t("lowAndOut")}
            selected={listFilter === "low_out"}
            onPress={() => setListFilter("low_out")}
          />
          <SelectChip
            label={`${t("selectedOnly")} (${selectedLines.length})`}
            selected={listFilter === "selected"}
            onPress={() => setListFilter("selected")}
          />
        </View>

        {/* Parts List with Current Stock + Add / Order Count */}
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
            const qty = orderQtyMap[item.itemId] ?? 0;
            const imgSource = resolvePartImageSource(item.imageUrl);

            return (
              <AppCard
                key={item.itemId}
                style={{
                  ...styles.partCard,
                  ...(qty > 0
                    ? { borderColor: colors.primary, borderWidth: 1.5 }
                    : {}),
                }}
              >
                <View style={styles.partRow}>
                  {imgSource ? (
                    <Image
                      source={imgSource}
                      style={[
                        styles.thumb,
                        { backgroundColor: colors.surfaceMuted },
                      ]}
                      contentFit="cover"
                    />
                  ) : (
                    <IconCircle icon="cube-outline" variant="soft" size={44} />
                  )}

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.partTitle, { color: colors.text }]}>
                      {item.itemName}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                      {item.category || "Other"} •{" "}
                      {item.plantScope ?? "Commercial"}
                    </Text>

                    <View style={styles.stockLine}>
                      <StatusPill
                        label={`${t("currentStock")}: ${item.currentStock} ${item.unit}`}
                        tone={stockTone(item)}
                      />
                    </View>
                  </View>

                  {/* Add Button or Live Order Qty Stepper */}
                  {qty === 0 ? (
                    <Pressable
                      onPress={() => setItemQty(item.itemId, 1)}
                      style={[
                        styles.addBtn,
                        { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text style={styles.addBtnText}>{t("addToOrder")}</Text>
                    </Pressable>
                  ) : (
                    <View style={styles.qtyControlWrap}>
                      <Text
                        style={{
                          color: colors.primary,
                          fontSize: 10.5,
                          fontWeight: "800",
                          marginBottom: 4,
                        }}
                      >
                        {t("orderQtyLabel")} ({item.unit})
                      </Text>
                      <View style={styles.stepper}>
                        <Pressable
                          onPress={() => setItemQty(item.itemId, qty - 1)}
                          style={[
                            styles.stepBtn,
                            { backgroundColor: colors.primarySoft },
                          ]}
                        >
                          <Ionicons
                            name="remove"
                            size={16}
                            color={colors.primary}
                          />
                        </Pressable>

                        <TextInput
                          value={String(qty)}
                          onChangeText={(v) => {
                            const cleaned = v.replace(/\D/g, "");
                            setItemQty(
                              item.itemId,
                              cleaned === "" ? 0 : Number(cleaned),
                            );
                          }}
                          keyboardType="number-pad"
                          style={[
                            styles.qtyInput,
                            {
                              backgroundColor: colors.inputBg,
                              borderColor: colors.border,
                              color: colors.text,
                            },
                          ]}
                        />

                        <Pressable
                          onPress={() => setItemQty(item.itemId, qty + 1)}
                          style={[
                            styles.stepBtn,
                            { backgroundColor: colors.primary },
                          ]}
                        >
                          <Ionicons name="add" size={16} color="#FFFFFF" />
                        </Pressable>
                      </View>
                    </View>
                  )}
                </View>
              </AppCard>
            );
          })
        )}

        {/* Dealer & PDF Sharing Details */}
        <AppCard style={{ marginTop: 8 }}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t("dealerDetailsSection")}
          </Text>

          <AppInput
            label={t("dealerNameLabel")}
            value={dealerName}
            onChangeText={(value) => {
              setSavedOrder(null);
              setDealerName(value);
            }}
            placeholder={t("dealerNamePlaceholder")}
          />

          <AppInput
            label={t("dealerPhoneLabel")}
            value={dealerPhone}
            onChangeText={(value) => {
              setSavedOrder(null);
              setDealerPhone(value.replace(/\D/g, "").slice(0, 12));
            }}
            placeholder={t("dealerPhonePlaceholder")}
            keyboardType="phone-pad"
          />

          <AppInput
            label={t("dealerEmailLabel")}
            value={dealerEmail}
            onChangeText={(value) => {
              setSavedOrder(null);
              setDealerEmail(value);
            }}
            placeholder={t("dealerEmailPlaceholder")}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <AppInput
            label={t("orderNotesLabel")}
            value={remarks}
            onChangeText={(value) => {
              setSavedOrder(null);
              setRemarks(value);
            }}
            placeholder={t("orderNotesPlaceholder")}
            multiline
          />

          <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
            {t("showStockInPdfLabel")}
          </Text>
          <View style={styles.filterRow}>
            <SelectChip
              label={t("hideForDealer")}
              selected={!includeCurrentStock}
              onPress={() => {
                setSavedOrder(null);
                setIncludeCurrentStock(false);
              }}
            />
            <SelectChip
              label={t("showForInternal")}
              selected={includeCurrentStock}
              onPress={() => {
                setSavedOrder(null);
                setIncludeCurrentStock(true);
              }}
            />
          </View>

          {/* Generate & Share Actions */}
          <View style={{ gap: 10, marginTop: 6 }}>
            <AppButton
              label={`${t("shareOrderPdfBtn")} (${selectedLines.length})`}
              loading={busyAction === "pdf"}
              onPress={() => void handleSharePdf()}
            />

            <View style={styles.shareRow}>
              <View style={{ flex: 1 }}>
                <AppButton
                  label={t("sendWhatsAppTextBtn")}
                  variant="outline"
                  loading={busyAction === "wa"}
                  onPress={() => void handleShareWhatsApp()}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  label={t("sendEmailOrderBtn")}
                  variant="outline"
                  loading={busyAction === "email"}
                  onPress={() => void handleShareEmail()}
                />
              </View>
            </View>
          </View>
        </AppCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 44 },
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
  helperRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 12,
  },
  helperBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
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
  partCard: { padding: 12, marginBottom: 10 },
  partRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  thumb: { width: 44, height: 44, borderRadius: 10 },
  partTitle: { fontSize: 14.5, fontWeight: "800" },
  stockLine: { flexDirection: "row", marginTop: 6 },
  addBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  addBtnText: { color: "#FFFFFF", fontSize: 13, fontWeight: "800" },
  qtyControlWrap: { alignItems: "flex-end" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 6 },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyInput: {
    width: 44,
    height: 30,
    borderWidth: 1,
    borderRadius: 8,
    textAlign: "center",
    fontSize: 13.5,
    fontWeight: "800",
    paddingVertical: 0,
  },
  sectionTitle: { fontSize: 16, fontWeight: "800", marginBottom: 12 },
  keyLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.55,
    marginBottom: 8,
  },
  shareRow: { flexDirection: "row", gap: 10 },
});
