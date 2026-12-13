import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/constants/collections";
import { logAdminActivity } from "@/services/activityLogService";
import { getNextSequentialCode } from "@/services/counterService";
import { getTimestampMillis } from "@/services/inventoryService";
import { exportHtmlAsPdf } from "@/services/reportService";
import {
    InventoryItem, LocalUserSession,
    OrderShareChannel, OrganizationSettings, PurchaseOrder,
    PurchaseOrderItem
} from "@/types/models";
import {
    buildOrgHeaderHtml,
    buildPdfFooterHtml,
    escapeHtml,
    PDF_BASE_CSS,
} from "@/utils/pdfTemplate";
import { getLocalDateString } from "@/utils/roCalculations";
import * as Clipboard from "expo-clipboard";
import {
    addDoc,
    arrayUnion,
    collection,
    doc,
    getDoc,
    getDocs,
    runTransaction,
    serverTimestamp,
    updateDoc,
} from "firebase/firestore";
import { Linking } from "react-native";
export interface StoreOrderLine {
  item: InventoryItem;
  orderQty: number;
}

export interface StoreOrderPayload {
  orderRef: string;
  orderDate: string;
  preparedByName: string;
  dealerName: string;
  dealerPhone: string;
  dealerEmail: string;
  remarks: string;
  includeCurrentStock: boolean;
  lines: StoreOrderLine[];
}

export function generateOrderReference(): string {
  const datePart = getLocalDateString().replace(/-/g, "");
  const suffix = String(Math.floor(100 + Math.random() * 900));
  return `ORD-${datePart}-${suffix}`;
}

export function buildStoreOrderPdfHtml(
  payload: StoreOrderPayload,
  org: OrganizationSettings,
): string {
  const totalQty = payload.lines.reduce((sum, l) => sum + l.orderQty, 0);

  const dealerBlock =
    payload.dealerName || payload.dealerPhone || payload.dealerEmail
      ? `
      <div class="section">
        <div class="section-title">Dealer / Supplier Details</div>
        <div class="kv-grid">
          ${payload.dealerName ? `<div class="kv-item"><div class="kv-k">Dealer Name</div><div class="kv-v">${escapeHtml(payload.dealerName)}</div></div>` : ""}
          ${payload.dealerPhone ? `<div class="kv-item"><div class="kv-k">WhatsApp / Phone</div><div class="kv-v">${escapeHtml(payload.dealerPhone)}</div></div>` : ""}
          ${payload.dealerEmail ? `<div class="kv-item"><div class="kv-k">Email</div><div class="kv-v">${escapeHtml(payload.dealerEmail)}</div></div>` : ""}
          <div class="kv-item"><div class="kv-k">Prepared By</div><div class="kv-v">${escapeHtml(payload.preparedByName)}</div></div>
        </div>
      </div>`
      : "";

  const currentStockHead = payload.includeCurrentStock
    ? "<th>Current Stock</th>"
    : "";

  const rowsHtml = payload.lines
    .map((line, index) => {
      const specs = [
        line.item.brandAndModel,
        line.item.subType,
        line.item.technicalSpecs,
      ]
        .filter(Boolean)
        .join(" • ");

      const currentStockCell = payload.includeCurrentStock
        ? `<td>${line.item.currentStock} ${escapeHtml(line.item.unit)}</td>`
        : "";

      return `
        <tr>
          <td>${index + 1}</td>
          <td>
            <strong>${escapeHtml(line.item.itemName)}</strong>
            ${specs ? `<div style="font-size:9.5px;color:#647A91;margin-top:2px;">${escapeHtml(specs)}</div>` : ""}
          </td>
          <td>${escapeHtml(line.item.category || "Other")}</td>
          <td>${escapeHtml(line.item.plantScope ?? "Commercial")}</td>
          ${currentStockCell}
          <td style="font-weight:800;color:#0B4C86;font-size:11.5px;">${line.orderQty} ${escapeHtml(line.item.unit)}</td>
        </tr>
      `;
    })
    .join("");

  const remarksHtml = payload.remarks.trim()
    ? `
      <div class="section">
        <div class="section-title">Delivery & Order Remarks</div>
        <p style="margin:4px 0 0 0;line-height:1.5;">${escapeHtml(payload.remarks.trim())}</p>
      </div>`
    : "";

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Parts Purchase Order ${escapeHtml(payload.orderRef)}</title>
        ${PDF_BASE_CSS}
      </head>
      <body>
        ${buildOrgHeaderHtml(
          org,
          `Parts Order (${payload.orderRef})`,
          `Order Date: ${payload.orderDate} • Prepared By: ${payload.preparedByName}`,
        )}

        <div class="kpi-grid">
          <div class="kpi-box">
            <div class="kpi-label">Order Reference</div>
            <div class="kpi-val">${escapeHtml(payload.orderRef)}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">Total Parts</div>
            <div class="kpi-val">${payload.lines.length}</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-label">Total Order Qty</div>
            <div class="kpi-val">${totalQty}</div>
          </div>
        </div>

        ${dealerBlock}

        <div class="section">
          <div class="section-title">Ordered Parts / Devices List</div>
          <table>
            <thead>
              <tr>
                <th style="width:28px;">#</th>
                <th>Part / Device Name & Specs</th>
                <th>Category</th>
                <th>Scope</th>
                ${currentStockHead}
                <th>Order Qty</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>
        </div>

        ${remarksHtml}

        ${buildPdfFooterHtml(org, `Order Ref: ${payload.orderRef}`)}
      </body>
    </html>
  `;
}

export function buildStoreOrderTextMessage(
  payload: StoreOrderPayload,
  org: OrganizationSettings,
): string {
  const itemLines = payload.lines.map((line, i) => {
    const brandPart = line.item.brandAndModel
      ? ` (${line.item.brandAndModel})`
      : "";
    return `${i + 1}. ${line.item.itemName}${brandPart} — *${line.orderQty} ${line.item.unit}*`;
  });

  const sections = [
    `*${org.organizationName} — RO Parts Order*`,
    `Order Ref: ${payload.orderRef} | Date: ${payload.orderDate}`,
    payload.dealerName ? `To: ${payload.dealerName}` : "",
    "",
    "*Order Items:*",
    ...itemLines,
    "",
    payload.remarks.trim() ? `Remarks: ${payload.remarks.trim()}` : "",
    org.address ? `Delivery Address: ${org.address}` : "",
    org.contactNumber ? `Contact: ${org.contactNumber}` : "",
    `Ordered By: ${payload.preparedByName}`,
  ];

  return sections
    .filter((line, idx, arr) => {
      if (line !== "") return true;
      return idx > 0 && arr[idx - 1] !== "";
    })
    .join("\n");
}

export async function shareStoreOrderPdf(
  payload: StoreOrderPayload,
  org: OrganizationSettings,
): Promise<void> {
  const html = buildStoreOrderPdfHtml(payload, org);
  await exportHtmlAsPdf(html, `RO Parts Order ${payload.orderRef}`);
}

export async function shareStoreOrderViaWhatsApp(
  payload: StoreOrderPayload,
  org: OrganizationSettings,
): Promise<"whatsapp" | "copied"> {
  const text = buildStoreOrderTextMessage(payload, org);
  await Clipboard.setStringAsync(text);

  const digits = payload.dealerPhone.replace(/\D/g, "");
  const phonePrefix =
    digits.length === 10 ? `91${digits}` : digits.length > 10 ? digits : "";
  const url = phonePrefix
    ? `https://wa.me/${phonePrefix}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;

  try {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
      return "whatsapp";
    }
  } catch {
    // Fallback already copied to clipboard
  }
  return "copied";
}

export async function shareStoreOrderViaEmail(
  payload: StoreOrderPayload,
  org: OrganizationSettings,
): Promise<"email" | "copied"> {
  const subject = `RO Parts Order (${payload.orderRef}) - ${org.organizationName}`;
  const plainBody = buildStoreOrderTextMessage(payload, org).replace(/\*/g, "");
  await Clipboard.setStringAsync(`${subject}\n\n${plainBody}`);

  const recipient = encodeURIComponent(payload.dealerEmail.trim());
  const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(
    subject,
  )}&body=${encodeURIComponent(plainBody)}`;

  try {
    const canOpen = await Linking.canOpenURL(mailtoUrl);
    if (canOpen) {
      await Linking.openURL(mailtoUrl);
      return "email";
    }
  } catch {
    // Fallback already copied to clipboard
  }
  return "copied";
}
// ============================================================================
// FIRESTORE ORDER HISTORY & STOCK RECEIPT
// ============================================================================
export async function createPurchaseOrder(
  payload: StoreOrderPayload,
  channel: OrderShareChannel,
  actor: LocalUserSession,
): Promise<PurchaseOrder> {
  const orderCode = await getNextSequentialCode("order");

  const items: PurchaseOrderItem[] = payload.lines.map((line) => ({
    itemId: line.item.itemId,
    itemName: line.item.itemName,
    category: line.item.category || "Other",
    plantScope: line.item.plantScope ?? "Commercial",
    unit: line.item.unit,
    currentStockAtOrder: line.item.currentStock,
    orderQty: line.orderQty,
    brandAndModel: line.item.brandAndModel || "",
    subType: line.item.subType || "",
    technicalSpecs: line.item.technicalSpecs || "",
  }));

  const totalOrderQty = items.reduce((sum, i) => sum + i.orderQty, 0);

  const docPayload = {
    orderCode,
    orderDate: payload.orderDate,
    dealerName: payload.dealerName.trim(),
    dealerPhone: payload.dealerPhone.trim(),
    dealerEmail: payload.dealerEmail.trim(),
    remarks: payload.remarks.trim(),
    includeCurrentStock: payload.includeCurrentStock,
    items,
    totalItemsCount: items.length,
    totalOrderQty,
    sharedVia: [channel] as OrderShareChannel[],
    status: "ordered" as const,
    createdByUserId: actor.userId,
    createdByName: actor.fullName,
    createdByRole: actor.role,
    createdAt: serverTimestamp(),
    receivedByUserId: null,
    receivedByName: null,
    receivedAt: null,
    cancelledByName: null,
    cancelledAt: null,
  };

  const ref = await addDoc(
    collection(db, COLLECTIONS.PURCHASE_ORDERS),
    docPayload,
  );

  await logAdminActivity(
    actor,
    "ORDER_CREATED",
    `Created parts order ${orderCode} (${items.length} parts, qty ${totalOrderQty})${
      docPayload.dealerName ? ` for ${docPayload.dealerName}` : ""
    }`,
  );

  return {
    ...docPayload,
    orderId: ref.id,
    createdAt: new Date().toISOString(),
  };
}

export async function addShareChannelToOrder(
  orderId: string,
  channel: OrderShareChannel,
): Promise<void> {
  await updateDoc(doc(db, COLLECTIONS.PURCHASE_ORDERS, orderId), {
    sharedVia: arrayUnion(channel),
  });
}

export async function getAllPurchaseOrders(): Promise<PurchaseOrder[]> {
  const snap = await getDocs(collection(db, COLLECTIONS.PURCHASE_ORDERS));
  return snap.docs
    .map((d) => ({
      ...(d.data() as Omit<PurchaseOrder, "orderId">),
      orderId: d.id,
    }))
    .sort(
      (a, b) =>
        getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt),
    );
}

export async function getPurchaseOrderById(
  orderId: string,
): Promise<PurchaseOrder | null> {
  const snap = await getDoc(doc(db, COLLECTIONS.PURCHASE_ORDERS, orderId));
  if (!snap.exists()) return null;
  return {
    ...(snap.data() as Omit<PurchaseOrder, "orderId">),
    orderId: snap.id,
  };
}

/**
 * Atomic transaction: marks order as "received", increments each part's
 * inventoryItems.currentStock, and writes IN entries into stockHistory.
 */
export async function receivePurchaseOrderIntoStock(
  orderId: string,
  actor: LocalUserSession,
): Promise<void> {
  const orderRef = doc(db, COLLECTIONS.PURCHASE_ORDERS, orderId);

  await runTransaction(db, async (tx) => {
    // PHASE 1: ALL READS FIRST
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists()) {
      throw new Error("Order not found.");
    }
    const order = orderSnap.data() as Omit<PurchaseOrder, "orderId">;
    if (order.status !== "ordered") {
      throw new Error("Order is already closed.");
    }

    const itemSnaps = await Promise.all(
      order.items.map(async (line) => {
        const ref = doc(db, COLLECTIONS.INVENTORY_ITEMS, line.itemId);
        const snap = await tx.get(ref);
        return { line, ref, snap };
      }),
    );

    // PHASE 2: ALL WRITES
    for (const { line, ref, snap } of itemSnaps) {
      if (!snap.exists()) continue;
      const itemData = snap.data() as Omit<InventoryItem, "itemId">;
      const previousStock = Number(itemData.currentStock ?? 0);
      const newStock = previousStock + Number(line.orderQty);

      tx.update(ref, {
        currentStock: newStock,
        updatedBy: actor.userId,
        updatedAt: serverTimestamp(),
      });

      const histRef = doc(collection(db, COLLECTIONS.STOCK_HISTORY));
      tx.set(histRef, {
        itemId: line.itemId,
        itemName: itemData.itemName,
        type: "IN",
        quantity: Number(line.orderQty),
        previousStock,
        newStock,
        remarks: `Received against ${order.orderCode}${
          order.dealerName ? ` (${order.dealerName})` : ""
        }`,
        performedByUserId: actor.userId,
        performedByName: actor.fullName,
        performedByRole: actor.role,
        createdAt: serverTimestamp(),
      });
    }

    tx.update(orderRef, {
      status: "received",
      receivedByUserId: actor.userId,
      receivedByName: actor.fullName,
      receivedAt: serverTimestamp(),
    });
  });

  await logAdminActivity(
    actor,
    "ORDER_RECEIVED",
    `Marked order ${orderId} received and added items to Store stock`,
  );
}

export async function updatePurchaseOrderStatus(
  orderId: string,
  status: "received" | "cancelled",
  actor: LocalUserSession,
): Promise<void> {
  const patch =
    status === "received"
      ? {
          status: "received",
          receivedByUserId: actor.userId,
          receivedByName: actor.fullName,
          receivedAt: serverTimestamp(),
        }
      : {
          status: "cancelled",
          cancelledByName: actor.fullName,
          cancelledAt: serverTimestamp(),
        };

  await updateDoc(doc(db, COLLECTIONS.PURCHASE_ORDERS, orderId), patch);

  await logAdminActivity(
    actor,
    status === "received" ? "ORDER_RECEIVED" : "ORDER_CANCELLED",
    `Marked order ${orderId} as ${status}`,
  );
}

/**
 * Converts a saved PurchaseOrder back into StoreOrderPayload so it can be
 * re-shared anytime via PDF, WhatsApp, or Email.
 */
export function purchaseOrderToPayload(
  order: PurchaseOrder,
): StoreOrderPayload {
  return {
    orderRef: order.orderCode,
    orderDate: order.orderDate,
    preparedByName: order.createdByName,
    dealerName: order.dealerName,
    dealerPhone: order.dealerPhone,
    dealerEmail: order.dealerEmail,
    remarks: order.remarks,
    includeCurrentStock: order.includeCurrentStock,
    lines: order.items.map((i) => ({
      orderQty: i.orderQty,
      item: {
        itemId: i.itemId,
        itemName: i.itemName,
        category: i.category,
        plantScope: i.plantScope,
        unit: i.unit,
        currentStock: i.currentStockAtOrder,
        minStockAlert: 0,
        brandAndModel: i.brandAndModel,
        subType: i.subType,
        technicalSpecs: i.technicalSpecs,
        status: "active",
        createdBy: order.createdByUserId,
        createdAt: order.createdAt,
        updatedAt: order.createdAt,
      },
    })),
  };
}
