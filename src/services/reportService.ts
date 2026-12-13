import { db } from "@/config/firebase";
import { COLLECTIONS } from "@/constants/collections";
import { getAllPlants } from "@/services/assetService";
import {
    getAllInventoryItems,
    getTimestampMillis,
} from "@/services/inventoryService";
import { getAllMaintenanceLogs } from "@/services/maintenanceService";
import { getOrganizationSettings } from "@/services/orgSettingsService";
import { getAllUsers } from "@/services/userService";
import {
    InventoryItem,
    MaintenanceLog,
    OrganizationSettings,
    Plant,
    StockHistoryEntry,
    User,
} from "@/types/models";
import { getLocalMonthString } from "@/utils/roCalculations";
import * as Clipboard from "expo-clipboard";
import { File as ExpoFile, Paths } from "expo-file-system";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { collection, getDocs } from "firebase/firestore";
import { Linking, Platform } from "react-native";

export type ReportType =
  | "monthly_ops"
  | "water_quality"
  | "inventory"
  | "worker_expense";

export interface ReportFilters {
  month: string; // YYYY-MM or "all"
  plantId: string; // "" = All Plants
  workerId: string; // "" = All Workers
}

export interface ReportDataset {
  org: OrganizationSettings;
  plants: Plant[];
  workers: User[];
  logs: MaintenanceLog[];
  inventory: InventoryItem[];
  stockHistory: StockHistoryEntry[];
}

export interface ReportSummaryCard {
  label: string;
  value: string;
  tone?: "blue" | "emerald" | "amber" | "rose";
}

export interface BuiltReport {
  reportType: ReportType;
  title: string;
  subtitle: string;
  fileStem: string;
  summary: ReportSummaryCard[];
  headers: string[];
  rows: string[][];
  whatsappText: string;
}

// ============================================================================
// LOAD ALL DATA IN ONE PARALLEL BATCH (0 COMPOSITE INDEXES REQUIRED)
// ============================================================================
export async function loadReportDataset(): Promise<ReportDataset> {
  const [org, plants, users, logs, inventory, historySnap] = await Promise.all([
    getOrganizationSettings(),
    getAllPlants(),
    getAllUsers(),
    getAllMaintenanceLogs(),
    getAllInventoryItems(),
    getDocs(collection(db, COLLECTIONS.STOCK_HISTORY)),
  ]);

  const stockHistory = historySnap.docs
    .map((d) => ({
      ...(d.data() as Omit<StockHistoryEntry, "historyId">),
      historyId: d.id,
    }))
    .sort(
      (a, b) =>
        getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt),
    );

  return {
    org,
    plants,
    workers: users.filter((u) => u.role === "worker" || u.role === "admin"),
    logs,
    inventory,
    stockHistory,
  };
}

export function getRecentMonthOptions(count = 6): {
  value: string;
  label: string;
}[] {
  const options: { value: string; label: string }[] = [];
  const now = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const value = getLocalMonthString(d);
    const label = d.toLocaleDateString("en-IN", {
      month: "short",
      year: "numeric",
    });
    options.push({ value, label });
  }
  return options;
}

function formatDateTime(ts: MaintenanceLog["performedAt"]): string {
  const ms = getTimestampMillis(ts);
  if (!ms) return "";
  return new Date(ms).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function filterLogs(
  logs: MaintenanceLog[],
  filters: ReportFilters,
): MaintenanceLog[] {
  return logs.filter((l) => {
    if (filters.month !== "all" && l.maintenanceMonth !== filters.month) {
      return false;
    }
    if (filters.plantId && l.plantId !== filters.plantId) return false;
    if (filters.workerId && l.performedByUserId !== filters.workerId) {
      return false;
    }
    return true;
  });
}

// ============================================================================
// BUILD STRUCTURED REPORT DATA FOR ANY OF THE 4 REPORT TYPES
// ============================================================================
export function buildReport(
  type: ReportType,
  dataset: ReportDataset,
  filters: ReportFilters,
): BuiltReport {
  const periodLabel = filters.month === "all" ? "All Months" : filters.month;
  const plantName = filters.plantId
    ? (dataset.plants.find((p) => p.plantId === filters.plantId)?.plantName ??
      "Selected Plant")
    : "All Plants";
  const workerName = filters.workerId
    ? (dataset.workers.find((w) => w.userId === filters.workerId)?.fullName ??
      "Selected Staff")
    : "All Staff";
  const subtitle = `Period: ${periodLabel} • Plant: ${plantName} • Staff: ${workerName}`;
  const matchedLogs = filterLogs(dataset.logs, filters);

  // --------------------------------------------------------------------------
  // 1. MONTHLY OPERATIONS & MAINTENANCE REPORT
  // --------------------------------------------------------------------------
  if (type === "monthly_ops") {
    const totalLitres = matchedLogs.reduce(
      (sum, l) => sum + (l.readings?.calculatedTotalLitres ?? 0),
      0,
    );
    const totalExpense = matchedLogs.reduce(
      (sum, l) => sum + (l.totalAdhocExpenseInr ?? 0),
      0,
    );
    const unpaidExpense = matchedLogs
      .filter((l) => !l.expensePaidToWorker)
      .reduce((sum, l) => sum + (l.totalAdhocExpenseInr ?? 0), 0);
    const alertCount = matchedLogs.filter(
      (l) => l.readings?.isTdsAlert || l.readings?.isPressureAlert,
    ).length;

    const headers = [
      "Date",
      "Code",
      "Plant",
      "Unit",
      "Visit Type",
      "Raw/Pure TDS",
      "Litres",
      "Parts Used",
      "Expense (INR)",
      "Done By",
      "Review",
    ];

    const rows = matchedLogs.map((l) => [
      l.maintenanceDate,
      l.maintenanceCode ?? "-",
      l.plantName,
      l.unitName,
      l.visitType,
      l.readings
        ? `${l.readings.rawWaterTds} / ${l.readings.afterServiceProductTds ?? l.readings.productWaterTds}`
        : "-",
      l.readings?.calculatedTotalLitres != null
        ? String(l.readings.calculatedTotalLitres)
        : "-",
      l.partsUsed.length > 0
        ? l.partsUsed.map((p) => `${p.itemName} (${p.quantity})`).join("; ")
        : "-",
      l.totalAdhocExpenseInr > 0
        ? `${l.totalAdhocExpenseInr} (${l.expensePaidToWorker ? "Paid" : "Unpaid"})`
        : "0",
      l.performedByName,
      l.reviewStatus,
    ]);

    const whatsappText = [
      `*${dataset.org.organizationName} — RO Operations Report*`,
      `Period: ${periodLabel} | Plant: ${plantName}`,
      `Total Visits: ${matchedLogs.length}`,
      `Pure Water Produced: ${totalLitres.toLocaleString("en-IN")} L`,
      `TDS/Pressure Alerts: ${alertCount}`,
      `Ad-Hoc Expenses: ₹${totalExpense} (Unpaid: ₹${unpaidExpense})`,
    ].join("\n");

    return {
      reportType: type,
      title: "Monthly RO Operations & Maintenance Report",
      subtitle,
      fileStem: `RO_Operations_${periodLabel}`,
      summary: [
        {
          label: "Total Visits",
          value: String(matchedLogs.length),
          tone: "blue",
        },
        {
          label: "Total Litres",
          value: `${totalLitres.toLocaleString("en-IN")} L`,
          tone: "emerald",
        },
        {
          label: "Alerts",
          value: String(alertCount),
          tone: alertCount > 0 ? "rose" : "emerald",
        },
        {
          label: "Ad-Hoc Expense",
          value: `₹${totalExpense}`,
          tone: unpaidExpense > 0 ? "amber" : "blue",
        },
      ],
      headers,
      rows,
      whatsappText,
    };
  }

  // --------------------------------------------------------------------------
  // 2. WATER QUALITY & TDS COMPLIANCE REPORT
  // --------------------------------------------------------------------------
  if (type === "water_quality") {
    const readingLogs = matchedLogs.filter((l) => Boolean(l.readings));
    const avgPureTds =
      readingLogs.length > 0
        ? Math.round(
            readingLogs.reduce(
              (sum, l) =>
                sum +
                (l.readings?.afterServiceProductTds ??
                  l.readings?.productWaterTds ??
                  0),
              0,
            ) / readingLogs.length,
          )
        : 0;
    const tdsAlerts = readingLogs.filter((l) => l.readings?.isTdsAlert).length;
    const pressureAlerts = readingLogs.filter(
      (l) => l.readings?.isPressureAlert,
    ).length;

    const headers = [
      "Date",
      "Plant",
      "Unit",
      "Raw TDS (ppm)",
      "Pure TDS (ppm)",
      "After-Service TDS",
      "RO / Reject LPH",
      "Recovery %",
      "Inlet / Mem Pressure",
      "Alert Flag",
    ];

    const rows = readingLogs.map((l) => {
      const r = l.readings!;
      const flags: string[] = [];
      if (r.isTdsAlert) flags.push("HIGH TDS");
      if (r.isPressureAlert) {
        flags.push(
          r.pressureStatus === "too_high" ? "HIGH PRESSURE" : "LOW PRESSURE",
        );
      }
      return [
        l.maintenanceDate,
        l.plantName,
        l.unitName,
        String(r.rawWaterTds),
        String(r.productWaterTds),
        r.afterServiceProductTds != null
          ? String(r.afterServiceProductTds)
          : "-",
        r.roFlowLph != null
          ? `${r.roFlowLph} / ${r.rejectFlowLph ?? "-"}`
          : "-",
        r.recoveryPercent != null ? `${r.recoveryPercent}%` : "-",
        r.inletPressure != null || r.membranePressure != null
          ? `${r.inletPressure ?? "-"} / ${r.membranePressure ?? "-"} kg/cm²`
          : "-",
        flags.length > 0 ? flags.join(", ") : "OK",
      ];
    });

    const whatsappText = [
      `*${dataset.org.organizationName} — Water Quality & TDS Report*`,
      `Period: ${periodLabel} | Plant: ${plantName}`,
      `Readings Logged: ${readingLogs.length}`,
      `Average Pure Water TDS: ${avgPureTds} ppm`,
      `High TDS Alerts: ${tdsAlerts} | Pressure Alerts: ${pressureAlerts}`,
    ].join("\n");

    return {
      reportType: type,
      title: "Water Quality & TDS Compliance Report",
      subtitle,
      fileStem: `RO_Water_Quality_${periodLabel}`,
      summary: [
        { label: "Readings", value: String(readingLogs.length), tone: "blue" },
        { label: "Avg Pure TDS", value: `${avgPureTds} ppm`, tone: "emerald" },
        {
          label: "TDS Alerts",
          value: String(tdsAlerts),
          tone: tdsAlerts > 0 ? "rose" : "emerald",
        },
        {
          label: "Pressure Alerts",
          value: String(pressureAlerts),
          tone: pressureAlerts > 0 ? "amber" : "emerald",
        },
      ],
      headers,
      rows,
      whatsappText,
    };
  }

  // --------------------------------------------------------------------------
  // 3. STORE INVENTORY & LOW-STOCK AUDIT REPORT
  // --------------------------------------------------------------------------
  if (type === "inventory") {
    const activeItems = dataset.inventory.filter((i) => i.status === "active");
    const lowStock = activeItems.filter(
      (i) => i.currentStock > 0 && i.currentStock <= i.minStockAlert,
    );
    const outOfStock = activeItems.filter((i) => i.currentStock === 0);

    const monthMoves = dataset.stockHistory.filter((h) => {
      if (filters.month === "all") return true;
      const ms = getTimestampMillis(h.createdAt);
      return ms > 0 && getLocalMonthString(new Date(ms)) === filters.month;
    });

    const headers = [
      "Part Name",
      "Category",
      "Scope",
      "Current Stock",
      "Min Alert",
      "Unit",
      "Stock Status",
      "Brand / Notes",
    ];

    const rows = activeItems.map((item) => [
      item.itemName,
      item.category || "Other",
      item.plantScope ?? "Commercial",
      String(item.currentStock),
      String(item.minStockAlert),
      item.unit,
      item.currentStock === 0
        ? "OUT OF STOCK"
        : item.currentStock <= item.minStockAlert
          ? "LOW STOCK"
          : "IN STOCK",
      item.brandAndModel || item.notes || "-",
    ]);

    const lowListPreview = [...outOfStock, ...lowStock]
      .slice(0, 8)
      .map(
        (i) =>
          `• ${i.itemName}: ${i.currentStock} ${i.unit} (Min ${i.minStockAlert})`,
      )
      .join("\n");

    const whatsappText = [
      `*${dataset.org.organizationName} — Store Inventory Report*`,
      `Active Parts: ${activeItems.length} | Movements (${periodLabel}): ${monthMoves.length}`,
      `Low Stock: ${lowStock.length} | Out of Stock: ${outOfStock.length}`,
      lowListPreview ? `\n*Restock Priority:*\n${lowListPreview}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    return {
      reportType: type,
      title: "Store Inventory & Low-Stock Audit Report",
      subtitle: `Period: ${periodLabel} • Total Active Parts: ${activeItems.length}`,
      fileStem: `RO_Store_Inventory_${periodLabel}`,
      summary: [
        {
          label: "Active Parts",
          value: String(activeItems.length),
          tone: "blue",
        },
        {
          label: "Low Stock",
          value: String(lowStock.length),
          tone: lowStock.length > 0 ? "amber" : "emerald",
        },
        {
          label: "Out of Stock",
          value: String(outOfStock.length),
          tone: outOfStock.length > 0 ? "rose" : "emerald",
        },
        {
          label: "Stock Moves",
          value: String(monthMoves.length),
          tone: "blue",
        },
      ],
      headers,
      rows,
      whatsappText,
    };
  }

  // --------------------------------------------------------------------------
  // 4. WORKER ACTIVITY & EXPENSE SETTLEMENT REPORT
  // --------------------------------------------------------------------------
  const workerMap = new Map<
    string,
    {
      name: string;
      visits: number;
      plants: Set<string>;
      partsQty: number;
      totalExp: number;
      paidExp: number;
      unpaidExp: number;
    }
  >();

  for (const log of matchedLogs) {
    const entry = workerMap.get(log.performedByUserId) ?? {
      name: log.performedByName,
      visits: 0,
      plants: new Set<string>(),
      partsQty: 0,
      totalExp: 0,
      paidExp: 0,
      unpaidExp: 0,
    };
    entry.visits += 1;
    entry.plants.add(log.plantName);
    entry.partsQty += log.partsUsed.reduce((s, p) => s + p.quantity, 0);
    entry.totalExp += log.totalAdhocExpenseInr ?? 0;
    if (log.expensePaidToWorker) {
      entry.paidExp += log.totalAdhocExpenseInr ?? 0;
    } else {
      entry.unpaidExp += log.totalAdhocExpenseInr ?? 0;
    }
    workerMap.set(log.performedByUserId, entry);
  }

  const workerRows = Array.from(workerMap.values()).sort(
    (a, b) => b.visits - a.visits,
  );
  const grandTotalExp = workerRows.reduce((s, w) => s + w.totalExp, 0);
  const grandPaidExp = workerRows.reduce((s, w) => s + w.paidExp, 0);
  const grandUnpaidExp = workerRows.reduce((s, w) => s + w.unpaidExp, 0);

  const headers = [
    "Staff Name",
    "Visits Logged",
    "Plants Covered",
    "Parts Used Qty",
    "Total Expense (INR)",
    "Paid (INR)",
    "Unpaid Balance (INR)",
  ];

  const rows = workerRows.map((w) => [
    w.name,
    String(w.visits),
    String(w.plants.size),
    String(w.partsQty),
    `₹${w.totalExp}`,
    `₹${w.paidExp}`,
    `₹${w.unpaidExp}`,
  ]);

  const workerSummaryLines = workerRows
    .map(
      (w) =>
        `• ${w.name}: ${w.visits} visits | Expense ₹${w.totalExp} (Unpaid ₹${w.unpaidExp})`,
    )
    .join("\n");

  const whatsappText = [
    `*${dataset.org.organizationName} — Worker & Expense Settlement*`,
    `Period: ${periodLabel} | Plant: ${plantName}`,
    `Total Expense: ₹${grandTotalExp} | Paid: ₹${grandPaidExp} | Unpaid: ₹${grandUnpaidExp}`,
    workerSummaryLines ? `\n${workerSummaryLines}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    reportType: type,
    title: "Worker Activity & Expense Settlement Report",
    subtitle,
    fileStem: `RO_Worker_Expenses_${periodLabel}`,
    summary: [
      { label: "Active Staff", value: String(workerRows.length), tone: "blue" },
      {
        label: "Total Visits",
        value: String(matchedLogs.length),
        tone: "emerald",
      },
      { label: "Paid", value: `₹${grandPaidExp}`, tone: "emerald" },
      {
        label: "Unpaid Due",
        value: `₹${grandUnpaidExp}`,
        tone: grandUnpaidExp > 0 ? "rose" : "emerald",
      },
    ],
    headers,
    rows,
    whatsappText,
  };
}

// ============================================================================
// HTML GENERATORS FOR CLIENT-SIDE A4 PDF EXPORTS
// ============================================================================
function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildOrgHeaderHtml(
  org: OrganizationSettings,
  title: string,
  subtitle: string,
): string {
  const generated = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `
    <div class="header">
      <div>
        <div class="org-name">${escapeHtml(org.organizationName)}</div>
        ${org.address ? `<div class="org-meta">${escapeHtml(org.address)}</div>` : ""}
        ${org.contactNumber ? `<div class="org-meta">Contact: ${escapeHtml(org.contactNumber)}</div>` : ""}
      </div>
      <div class="meta-right">
        <div class="doc-title">${escapeHtml(title)}</div>
        <div class="org-meta">${escapeHtml(subtitle)}</div>
        <div class="org-meta">Generated: ${escapeHtml(generated)}</div>
      </div>
    </div>
  `;
}

const PDF_BASE_CSS = `
  <style>
    @page { size: A4; margin: 14mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; color: #0F2942; font-size: 11px; margin: 0; padding: 16px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2.5px solid #136CB8; padding-bottom: 10px; margin-bottom: 14px; gap: 16px; }
    .org-name { font-size: 18px; font-weight: 800; color: #136CB8; }
    .doc-title { font-size: 14px; font-weight: 800; color: #0F2942; }
    .org-meta { font-size: 10px; color: #647A91; margin-top: 2px; }
    .meta-right { text-align: right; }
    .kpi-grid { display: flex; gap: 10px; margin-bottom: 14px; }
    .kpi-box { flex: 1; background: #F0F7FF; border: 1px solid #CBE2FA; border-radius: 8px; padding: 8px 10px; }
    .kpi-label { font-size: 9px; font-weight: 700; text-transform: uppercase; color: #647A91; letter-spacing: 0.4px; }
    .kpi-val { font-size: 15px; font-weight: 800; color: #0B4C86; margin-top: 2px; }
    table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 10px; }
    th { background: #136CB8; color: #FFFFFF; text-align: left; padding: 6px 7px; font-weight: 700; }
    td { border-bottom: 1px solid #E2EDF8; padding: 6px 7px; vertical-align: top; }
    tr:nth-child(even) td { background: #F8FBFF; }
    .section { margin-top: 14px; border: 1px solid #E2EDF8; border-radius: 8px; padding: 10px 12px; }
    .section-title { font-size: 12px; font-weight: 800; color: #136CB8; margin-bottom: 6px; text-transform: uppercase; }
    .kv-grid { display: flex; flex-wrap: wrap; gap: 8px 18px; }
    .kv-item { min-width: 140px; }
    .kv-k { font-size: 9px; color: #647A91; text-transform: uppercase; font-weight: 700; }
    .kv-v { font-size: 12px; color: #0F2942; font-weight: 700; margin-top: 1px; }
    .footer { margin-top: 18px; border-top: 1px solid #E2EDF8; padding-top: 8px; font-size: 9px; color: #647A91; display: flex; justify-content: space-between; }
  </style>
`;

export function buildReportPdfHtml(
  report: BuiltReport,
  org: OrganizationSettings,
): string {
  const kpiHtml = report.summary
    .map(
      (s) => `
      <div class="kpi-box">
        <div class="kpi-label">${escapeHtml(s.label)}</div>
        <div class="kpi-val">${escapeHtml(s.value)}</div>
      </div>`,
    )
    .join("");

  const headHtml = report.headers
    .map((h) => `<th>${escapeHtml(h)}</th>`)
    .join("");

  const bodyHtml =
    report.rows.length === 0
      ? `<tr><td colspan="${report.headers.length}" style="text-align:center;padding:16px;color:#647A91;">No records found</td></tr>`
      : report.rows
          .map(
            (row) =>
              `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`,
          )
          .join("");

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(report.title)}</title>
        ${PDF_BASE_CSS}
      </head>
      <body>
        ${buildOrgHeaderHtml(org, report.title, report.subtitle)}
        <div class="kpi-grid">${kpiHtml}</div>
        <table>
          <thead><tr>${headHtml}</tr></thead>
          <tbody>${bodyHtml}</tbody>
        </table>
        <div class="footer">
          <span>${escapeHtml(org.organizationName)}</span>
          <span>Generated by RO Plant Manager</span>
        </div>
      </body>
    </html>
  `;
}

export function buildSingleVisitPdfHtml(
  log: MaintenanceLog,
  org: OrganizationSettings,
): string {
  const readingsHtml = log.readings
    ? `
      <div class="section">
        <div class="section-title">RO Operational Readings</div>
        <div class="kv-grid">
          <div class="kv-item"><div class="kv-k">Raw TDS</div><div class="kv-v">${log.readings.rawWaterTds} ppm</div></div>
          <div class="kv-item"><div class="kv-k">Pure Product TDS</div><div class="kv-v">${log.readings.productWaterTds} ppm</div></div>
          ${log.readings.afterServiceProductTds != null ? `<div class="kv-item"><div class="kv-k">After-Service TDS</div><div class="kv-v">${log.readings.afterServiceProductTds} ppm</div></div>` : ""}
          ${log.readings.roFlowLph != null ? `<div class="kv-item"><div class="kv-k">RO / Reject Flow</div><div class="kv-v">${log.readings.roFlowLph} / ${log.readings.rejectFlowLph ?? "-"} LPH</div></div>` : ""}
          ${log.readings.runningHours != null ? `<div class="kv-item"><div class="kv-k">Running Hours</div><div class="kv-v">${log.readings.runningHours} hrs</div></div>` : ""}
          ${log.readings.calculatedTotalLitres != null ? `<div class="kv-item"><div class="kv-k">Total Litres</div><div class="kv-v">${log.readings.calculatedTotalLitres} L (${log.readings.recoveryPercent ?? "-"}%)</div></div>` : ""}
          ${log.readings.inletPressure != null || log.readings.membranePressure != null ? `<div class="kv-item"><div class="kv-k">Inlet / Membrane Pressure</div><div class="kv-v">${log.readings.inletPressure ?? "-"} / ${log.readings.membranePressure ?? "-"} kg/cm²</div></div>` : ""}
        </div>
      </div>`
    : "";

  const actionsHtml =
    log.deviceActions.length > 0
      ? `
      <div class="section">
        <div class="section-title">Device Maintenance Actions</div>
        <table>
          <thead><tr><th>Device</th><th>Action Taken</th></tr></thead>
          <tbody>
            ${log.deviceActions
              .map(
                (a) =>
                  `<tr><td>${escapeHtml(a.deviceLabel)}</td><td>${escapeHtml(a.actionTaken)}</td></tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>`
      : "";

  const partsHtml =
    log.partsUsed.length > 0
      ? `
      <div class="section">
        <div class="section-title">Replaced Store Parts</div>
        <table>
          <thead><tr><th>Part Name</th><th>Quantity</th><th>Device</th></tr></thead>
          <tbody>
            ${log.partsUsed
              .map(
                (p) =>
                  `<tr><td>${escapeHtml(p.itemName)}</td><td>${p.quantity} ${escapeHtml(p.unit)}</td><td>${escapeHtml(p.deviceLabel || "-")}</td></tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>`
      : "";

  const expensesHtml =
    log.adhocExpenses.length > 0
      ? `
      <div class="section">
        <div class="section-title">Ad-Hoc Expenses (Total: ₹${log.totalAdhocExpenseInr} — ${log.expensePaidToWorker ? "Paid" : "Unpaid"})</div>
        <table>
          <thead><tr><th>Item</th><th>Amount (INR)</th></tr></thead>
          <tbody>
            ${log.adhocExpenses
              .map(
                (e) =>
                  `<tr><td>${escapeHtml(e.title)}</td><td>₹${e.amountInr}</td></tr>`,
              )
              .join("")}
          </tbody>
        </table>
      </div>`
      : "";

  const notesHtml =
    log.problemDescription || log.workPerformed || log.reviewNote
      ? `
      <div class="section">
        <div class="section-title">Work & Review Notes</div>
        ${log.problemDescription ? `<p><strong>Problem:</strong> ${escapeHtml(log.problemDescription)}</p>` : ""}
        ${log.workPerformed ? `<p><strong>Work Performed:</strong> ${escapeHtml(log.workPerformed)}</p>` : ""}
        ${log.reviewNote ? `<p><strong>Admin Review (${escapeHtml(log.reviewStatus)}):</strong> ${escapeHtml(log.reviewNote)}</p>` : ""}
      </div>`
      : "";

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>Visit Report ${escapeHtml(log.maintenanceCode ?? log.maintenanceId)}</title>
        ${PDF_BASE_CSS}
      </head>
      <body>
        ${buildOrgHeaderHtml(
          org,
          `RO Service Visit Report (${log.maintenanceCode ?? "VISIT"})`,
          `${log.plantName} — ${log.unitName} • ${formatDateTime(log.performedAt)}`,
        )}
        <div class="section">
          <div class="section-title">Site & Visit Overview</div>
          <div class="kv-grid">
            <div class="kv-item"><div class="kv-k">Client</div><div class="kv-v">${escapeHtml(log.clientName)}</div></div>
            <div class="kv-item"><div class="kv-k">Location</div><div class="kv-v">${escapeHtml(log.locationName)}</div></div>
            <div class="kv-item"><div class="kv-k">Plant Type</div><div class="kv-v">${escapeHtml(log.plantType)}</div></div>
            <div class="kv-item"><div class="kv-k">Visit Type</div><div class="kv-v">${escapeHtml(log.visitType)}</div></div>
            <div class="kv-item"><div class="kv-k">Technician</div><div class="kv-v">${escapeHtml(log.performedByName)}</div></div>
            <div class="kv-item"><div class="kv-k">Review Status</div><div class="kv-v">${escapeHtml(log.reviewStatus)}</div></div>
          </div>
        </div>
        ${readingsHtml}
        ${actionsHtml}
        ${partsHtml}
        ${expensesHtml}
        ${notesHtml}
        <div class="footer">
          <span>${escapeHtml(org.organizationName)}</span>
          <span>Visit ID: ${escapeHtml(log.maintenanceCode ?? log.maintenanceId)}</span>
        </div>
      </body>
    </html>
  `;
}

// ============================================================================
// PLATFORM-SAFE EXPORTS (WEB + ANDROID + IOS)
// ============================================================================
function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function exportHtmlAsPdf(
  html: string,
  dialogTitle: string,
): Promise<void> {
  if (Platform.OS === "web") {
    const popup = window.open("", "_blank", "width=900,height=700");
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
      popup.focus();
      setTimeout(() => popup.print(), 300);
      return;
    }
    await Print.printAsync({ html });
    return;
  }

  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: "application/pdf",
      dialogTitle,
      UTI: "com.adobe.pdf",
    });
  } else {
    await Print.printAsync({ uri });
  }
}

export async function exportReportAsCsv(report: BuiltReport): Promise<void> {
  const lines = [
    report.headers.map(escapeCsvCell).join(","),
    ...report.rows.map((row) => row.map(escapeCsvCell).join(",")),
  ];
  // UTF-8 BOM ensures Excel renders ₹, Hindi, and Gujarati cleanly
  const csvContent = `\uFEFF${lines.join("\r\n")}`;
  const safeStem = report.fileStem.replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = `${safeStem}.csv`;

  if (Platform.OS === "web") {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    return;
  }

  const file = new ExpoFile(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(csvContent);

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(file.uri, {
      mimeType: "text/csv",
      dialogTitle: report.title,
      UTI: "public.comma-separated-values-text",
    });
  }
}

export async function shareWhatsAppTextSummary(
  text: string,
): Promise<"whatsapp" | "copied"> {
  await Clipboard.setStringAsync(text);
  const waUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
  try {
    const supported = await Linking.canOpenURL(waUrl);
    if (supported) {
      await Linking.openURL(waUrl);
      return "whatsapp";
    }
  } catch {
    // Fallback to clipboard copy already completed above
  }
  return "copied";
}
