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
import {
    DEFAULT_ORG_SETTINGS,
    getOrganizationSettings,
} from "@/services/orgSettingsService";
import {
    addShareChannelToOrder,
    getPurchaseOrderById,
    purchaseOrderToPayload,
    receivePurchaseOrderIntoStock,
    shareStoreOrderPdf,
    shareStoreOrderViaEmail,
    shareStoreOrderViaWhatsApp,
    updatePurchaseOrderStatus,
} from "@/services/storeOrderService";
import { OrganizationSettings, PurchaseOrder } from "@/types/models";
import { confirmAction, showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import {
    Redirect,
    router,
    useFocusEffect,
    useLocalSearchParams,
} from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function OrderDetailScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<PurchaseOrder | null>(null);
  const [org, setOrg] = useState<OrganizationSettings>(DEFAULT_ORG_SETTINGS);
  const [busy, setBusy] = useState<"pdf" | "wa" | "email" | "status" | null>(
    null,
  );

  const loadDetail = useCallback(async () => {
    if (!orderId) return;
    setLoading(true);
    try {
      const [found, orgSettings] = await Promise.all([
        getPurchaseOrderById(orderId),
        getOrganizationSettings(),
      ]);
      setOrder(found);
      setOrg(orgSettings);
    } catch {
      showNotice(t("orderDetailsTitle"), t("errNetworkLogin"), "error");
    } finally {
      setLoading(false);
    }
  }, [orderId, t]);

  useFocusEffect(
    useCallback(() => {
      if (session?.role === "worker") return;
      void loadDetail();
    }, [loadDetail, session?.role]),
  );

  if (!session) return <Redirect href="/login" />;
  if (session.role === "worker") return <Redirect href="/(tabs)/home" />;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/store/order-history" as never);
  };

  const handleReshare = async (channel: "pdf" | "wa" | "email") => {
    if (!order) return;
    const payload = purchaseOrderToPayload(order);
    setBusy(channel);
    try {
      if (channel === "pdf") {
        await shareStoreOrderPdf(payload, org);
        void addShareChannelToOrder(order.orderId, "pdf");
        showNotice(t("orderDetailsTitle"), t("orderPdfReadyMsg"), "success");
      } else if (channel === "wa") {
        const res = await shareStoreOrderViaWhatsApp(payload, org);
        void addShareChannelToOrder(order.orderId, "whatsapp");
        if (res === "copied") {
          showNotice(
            t("sendWhatsAppTextBtn"),
            t("whatsappCopiedMsg"),
            "success",
          );
        }
      } else {
        const res = await shareStoreOrderViaEmail(payload, org);
        void addShareChannelToOrder(order.orderId, "email");
        showNotice(
          t("sendEmailOrderBtn"),
          res === "email" ? t("orderEmailOpenedMsg") : t("orderEmailCopiedMsg"),
          "success",
        );
      }
      void loadDetail();
    } catch {
      showNotice(t("orderDetailsTitle"), t("errExportFailed"), "error");
    } finally {
      setBusy(null);
    }
  };

  const handleReceiveAndAddStock = () => {
    if (!order || !session) return;
    confirmAction(
      t("markReceivedAddStockBtn"),
      t("confirmReceiveAddStock"),
      t("confirm"),
      t("cancel"),
      async () => {
        setBusy("status");
        try {
          await receivePurchaseOrderIntoStock(order.orderId, session);
          showNotice(order.orderCode, t("orderReceivedStockMsg"), "success");
          await loadDetail();
        } finally {
          setBusy(null);
        }
      },
    );
  };

  const handleStatusOnly = (status: "received" | "cancelled") => {
    if (!order || !session) return;
    const run = async () => {
      setBusy("status");
      try {
        await updatePurchaseOrderStatus(order.orderId, status, session);
        showNotice(order.orderCode, t("orderStatusUpdatedMsg"), "success");
        await loadDetail();
      } finally {
        setBusy(null);
      }
    };

    if (status === "cancelled") {
      confirmAction(
        t("cancelOrderBtn"),
        t("confirmCancelOrder"),
        t("cancelOrderBtn"),
        t("cancel"),
        run,
      );
      return;
    }
    void run();
  };

  return (
    <AppScreen>
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
          {order?.orderCode ?? t("orderDetailsTitle")}
        </Text>
        {order ? (
          <StatusPill
            label={
              order.status === "received"
                ? t("statusReceived")
                : order.status === "cancelled"
                  ? t("statusCancelled")
                  : t("statusOrdered")
            }
            tone={
              order.status === "received"
                ? "success"
                : order.status === "cancelled"
                  ? "danger"
                  : "warning"
            }
          />
        ) : null}
      </View>

      {loading ? (
        <AppCard>
          <ActivityIndicator
            color={colors.primary}
            style={{ marginVertical: 20 }}
          />
        </AppCard>
      ) : !order ? (
        <AppCard>
          <Text style={{ color: colors.textMuted }}>{t("noOrdersYet")}</Text>
        </AppCard>
      ) : (
        <>
          <HeroBanner
            eyebrow={`${order.orderCode} • ${order.orderDate}`}
            title={order.dealerName || t("orderPartsTitle")}
            subtitle={`${order.totalItemsCount} ${t("totalParts")} • ${t("totalOrderQty")}: ${order.totalOrderQty}`}
          />

          {/* Overview & Dealer Details */}
          <AppCard>
            <KeyValueRow
              label={t("preparedByLabel")}
              value={order.createdByName}
            />
            {order.dealerPhone ? (
              <KeyValueRow
                label={t("dealerPhoneLabel")}
                value={order.dealerPhone}
              />
            ) : null}
            {order.dealerEmail ? (
              <KeyValueRow
                label={t("dealerEmailLabel")}
                value={order.dealerEmail}
              />
            ) : null}
            <KeyValueRow
              label={t("sharedViaLabel")}
              value={order.sharedVia.map((c) => c.toUpperCase()).join(" • ")}
            />
            {order.receivedByName ? (
              <KeyValueRow
                label={t("receivedByLabel")}
                value={order.receivedByName}
              />
            ) : null}
            {order.remarks ? (
              <KeyValueRow
                label={t("orderNotesLabel")}
                value={order.remarks}
                showDivider={false}
              />
            ) : null}
          </AppCard>

          {/* Ordered Parts List */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("orderedItemsSection")} ({order.items.length})
            </Text>
            {order.items.map((item, idx) => (
              <View
                key={`${item.itemId}_${idx}`}
                style={[
                  styles.itemRow,
                  idx < order.items.length - 1 && {
                    borderBottomWidth: 1,
                    borderBottomColor: colors.divider,
                  },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: colors.text, fontWeight: "800" }}>
                    {idx + 1}. {item.itemName}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {item.category || "Other"} •{" "}
                    {item.plantScope ?? "Commercial"}
                    {item.brandAndModel ? ` • ${item.brandAndModel}` : ""}
                  </Text>
                </View>
                <Text
                  style={{
                    color: colors.primary,
                    fontWeight: "800",
                    fontSize: 15,
                  }}
                >
                  {item.orderQty} {item.unit}
                </Text>
              </View>
            ))}
          </AppCard>

          {/* Order Actions (When still in "ordered" status) */}
          {order.status === "ordered" ? (
            <AppCard>
              <View style={{ gap: 10 }}>
                <AppButton
                  label={t("markReceivedAddStockBtn")}
                  loading={busy === "status"}
                  onPress={handleReceiveAndAddStock}
                />
                <AppButton
                  label={t("markReceivedOnlyBtn")}
                  variant="outline"
                  loading={busy === "status"}
                  onPress={() => handleStatusOnly("received")}
                />
                <AppButton
                  label={t("cancelOrderBtn")}
                  variant="danger"
                  loading={busy === "status"}
                  onPress={() => handleStatusOnly("cancelled")}
                />
              </View>
            </AppCard>
          ) : null}

          {/* Re-Share Options */}
          <AppCard>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              {t("reshareSection")}
            </Text>
            <View style={{ gap: 10 }}>
              <AppButton
                label={t("shareOrderPdfBtn")}
                variant="outline"
                loading={busy === "pdf"}
                onPress={() => void handleReshare("pdf")}
              />
              <View style={styles.shareRow}>
                <View style={{ flex: 1 }}>
                  <AppButton
                    label={t("sendWhatsAppTextBtn")}
                    variant="outline"
                    loading={busy === "wa"}
                    onPress={() => void handleReshare("wa")}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <AppButton
                    label={t("sendEmailOrderBtn")}
                    variant="outline"
                    loading={busy === "email"}
                    onPress={() => void handleReshare("email")}
                  />
                </View>
              </View>
            </View>
          </AppCard>
        </>
      )}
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
  sectionTitle: { fontSize: 15.5, fontWeight: "800", marginBottom: 10 },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
  },
  shareRow: { flexDirection: "row", gap: 10 },
});
