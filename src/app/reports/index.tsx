import {
    AppButton,
    AppCard,
    AppScreen,
    CompactKpiCard,
    KeyValueRow,
    SelectChip,
} from "@/components/ui/BaseUI";
import { CardAccentName } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    buildReport,
    buildReportPdfHtml,
    exportHtmlAsPdf,
    exportReportAsCsv,
    getRecentMonthOptions,
    loadReportDataset,
    ReportDataset,
    ReportFilters,
    ReportType,
    shareWhatsAppTextSummary,
} from "@/services/reportService";
import { showNotice } from "@/utils/alerts";
import { getLocalMonthString } from "@/utils/roCalculations";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function ReportsHubScreen() {
  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [dataset, setDataset] = useState<ReportDataset | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<"pdf" | "csv" | "wa" | null>(null);

  const [reportType, setReportType] = useState<ReportType>("monthly_ops");
  const [filters, setFilters] = useState<ReportFilters>({
    month: getLocalMonthString(),
    plantId: "",
    workerId: "",
  });

  const monthOptions = useMemo(() => getRecentMonthOptions(6), []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const data = await loadReportDataset();
      setDataset(data);
    } catch {
      showNotice(t("reportsTitle"), t("errNetworkLogin"), "error");
    } finally {
      setLoading(false);
    }
  }, [t]);

  useFocusEffect(
    useCallback(() => {
      if (session?.role !== "admin") return;
      void loadData();
    }, [loadData, session?.role]),
  );

  const builtReport = useMemo(() => {
    if (!dataset) return null;
    return buildReport(reportType, dataset, filters);
  }, [dataset, reportType, filters]);

  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") return <Redirect href="/(tabs)/home" />;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(tabs)/reports" as never);
  };

  const handleExportPdf = async () => {
    if (!builtReport || !dataset) return;
    if (builtReport.rows.length === 0) {
      showNotice(t("reportsTitle"), t("errNoReportData"), "warning");
      return;
    }
    setExporting("pdf");
    try {
      const html = buildReportPdfHtml(builtReport, dataset.org);
      await exportHtmlAsPdf(html, builtReport.title);
      showNotice(t("exportPdfBtn"), t("pdfExportedMsg"), "success");
    } catch {
      showNotice(t("exportPdfBtn"), t("errExportFailed"), "error");
    } finally {
      setExporting(null);
    }
  };

  const handleExportCsv = async () => {
    if (!builtReport) return;
    if (builtReport.rows.length === 0) {
      showNotice(t("reportsTitle"), t("errNoReportData"), "warning");
      return;
    }
    setExporting("csv");
    try {
      await exportReportAsCsv(builtReport);
      showNotice(t("exportCsvBtn"), t("csvExportedMsg"), "success");
    } catch {
      showNotice(t("exportCsvBtn"), t("errExportFailed"), "error");
    } finally {
      setExporting(null);
    }
  };

  const handleShareWhatsApp = async () => {
    if (!builtReport) return;
    setExporting("wa");
    try {
      const mode = await shareWhatsAppTextSummary(builtReport.whatsappText);
      if (mode === "copied") {
        showNotice(t("shareWhatsAppBtn"), t("whatsappCopiedMsg"), "success");
      }
    } catch {
      showNotice(t("shareWhatsAppBtn"), t("errExportFailed"), "error");
    } finally {
      setExporting(null);
    }
  };

  const reportTypes: { type: ReportType; label: string }[] = [
    { type: "monthly_ops", label: t("reportMonthlyOps") },
    { type: "water_quality", label: t("reportWaterQuality") },
    { type: "inventory", label: t("reportInventory") },
    { type: "worker_expense", label: t("reportWorkerExpense") },
  ];

  const kpiIconForIndex = (idx: number): keyof typeof Ionicons.glyphMap => {
    if (reportType === "inventory") {
      return (
        (
          [
            "cube-outline",
            "alert-circle-outline",
            "close-circle-outline",
            "swap-vertical-outline",
          ] as const
        )[idx] ?? "cube-outline"
      );
    }
    if (reportType === "water_quality") {
      return (
        (
          [
            "water-outline",
            "speedometer-outline",
            "warning-outline",
            "pulse-outline",
          ] as const
        )[idx] ?? "water-outline"
      );
    }
    if (reportType === "worker_expense") {
      return (
        (
          [
            "people-outline",
            "clipboard-outline",
            "checkmark-circle-outline",
            "cash-outline",
          ] as const
        )[idx] ?? "cash-outline"
      );
    }
    return (
      (
        [
          "clipboard-outline",
          "water-outline",
          "warning-outline",
          "wallet-outline",
        ] as const
      )[idx] ?? "clipboard-outline"
    );
  };

  const showPlantAndWorkerFilters = reportType !== "inventory";

  return (
    <AppScreen>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.text }]}>
            {t("reportsTitle")}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 12 }}>
            {t("reportsSubtitle")}
          </Text>
        </View>
        <Pressable onPress={() => void loadData()} style={styles.backBtn}>
          <Ionicons name="refresh-outline" size={22} color={colors.primary} />
        </Pressable>
      </View>

      {loading || !dataset || !builtReport ? (
        <AppCard>
          <ActivityIndicator
            color={colors.primary}
            style={{ marginVertical: 24 }}
          />
        </AppCard>
      ) : (
        <>
          {/* Report Type Selector */}
          <AppCard>
            <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
              {t("reportTypeLabel")}
            </Text>
            <View style={styles.chipsRow}>
              {reportTypes.map((rt) => (
                <SelectChip
                  key={rt.type}
                  label={rt.label}
                  selected={reportType === rt.type}
                  onPress={() => setReportType(rt.type)}
                />
              ))}
            </View>

            {/* Month Filter */}
            <Text style={[styles.keyLabel, { color: colors.textMuted }]}>
              {t("filterMonth")}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.hScrollRow}
            >
              <SelectChip
                label={t("allUsers")}
                selected={filters.month === "all"}
                onPress={() => setFilters((f) => ({ ...f, month: "all" }))}
              />
              {monthOptions.map((m) => (
                <SelectChip
                  key={m.value}
                  label={m.label}
                  selected={filters.month === m.value}
                  onPress={() => setFilters((f) => ({ ...f, month: m.value }))}
                />
              ))}
            </ScrollView>

            {/* Plant & Staff Filters (hidden for Store Inventory report) */}
            {showPlantAndWorkerFilters ? (
              <>
                <Text
                  style={[
                    styles.keyLabel,
                    { color: colors.textMuted, marginTop: 12 },
                  ]}
                >
                  {t("roPlants")}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.hScrollRow}
                >
                  <SelectChip
                    label={t("allPlants")}
                    selected={filters.plantId === ""}
                    onPress={() => setFilters((f) => ({ ...f, plantId: "" }))}
                  />
                  {dataset.plants.map((p) => (
                    <SelectChip
                      key={p.plantId}
                      label={p.plantName}
                      selected={filters.plantId === p.plantId}
                      onPress={() =>
                        setFilters((f) => ({ ...f, plantId: p.plantId }))
                      }
                    />
                  ))}
                </ScrollView>

                <Text
                  style={[
                    styles.keyLabel,
                    { color: colors.textMuted, marginTop: 12 },
                  ]}
                >
                  {t("roleWorker")}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.hScrollRow}
                >
                  <SelectChip
                    label={t("allWorkers")}
                    selected={filters.workerId === ""}
                    onPress={() => setFilters((f) => ({ ...f, workerId: "" }))}
                  />
                  {dataset.workers.map((w) => (
                    <SelectChip
                      key={w.userId}
                      label={w.fullName}
                      selected={filters.workerId === w.userId}
                      onPress={() =>
                        setFilters((f) => ({ ...f, workerId: w.userId }))
                      }
                    />
                  ))}
                </ScrollView>
              </>
            ) : null}
          </AppCard>

          {/* Compact 2x2 Summary KPI Grid */}
          <View style={styles.kpiGrid}>
            {builtReport.summary.map((item, idx) => (
              <CompactKpiCard
                key={item.label}
                label={item.label}
                value={item.value}
                icon={kpiIconForIndex(idx)}
                accent={(item.tone ?? "blue") as CardAccentName}
                alertFlag={
                  item.tone === "rose" &&
                  item.value !== "0" &&
                  item.value !== "₹0"
                }
              />
            ))}
          </View>

          {/* Export Action Buttons */}
          <AppCard style={{ marginTop: 12 }}>
            <View style={styles.exportRow}>
              <View style={{ flex: 1 }}>
                <AppButton
                  label={t("exportPdfBtn")}
                  loading={exporting === "pdf"}
                  onPress={() => void handleExportPdf()}
                />
              </View>
              <View style={{ flex: 1 }}>
                <AppButton
                  label={t("exportCsvBtn")}
                  variant="outline"
                  loading={exporting === "csv"}
                  onPress={() => void handleExportCsv()}
                />
              </View>
            </View>
            <View style={{ marginTop: 10 }}>
              <AppButton
                label={t("shareWhatsAppBtn")}
                variant="outline"
                loading={exporting === "wa"}
                onPress={() => void handleShareWhatsApp()}
              />
            </View>
          </AppCard>

          {/* Live Preview List (First 12 Rows) */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            {t("previewRecords")} ({builtReport.rows.length})
          </Text>

          {builtReport.rows.length === 0 ? (
            <AppCard>
              <Text
                style={{
                  color: colors.textMuted,
                  textAlign: "center",
                  paddingVertical: 14,
                }}
              >
                {t("errNoReportData")}
              </Text>
            </AppCard>
          ) : (
            builtReport.rows.slice(0, 12).map((row, rIdx) => (
              <AppCard key={`row_${rIdx}`} style={{ paddingVertical: 10 }}>
                <Text
                  style={[styles.previewHeading, { color: colors.primary }]}
                >
                  {row[0]} • {row[2] || row[1]}
                </Text>
                {builtReport.headers.slice(1, 7).map((header, cIdx) => {
                  const val = row[cIdx + 1];
                  if (!val || val === "-") return null;
                  return (
                    <KeyValueRow
                      key={`${rIdx}_${header}`}
                      label={header}
                      value={val}
                      showDivider={cIdx < 5}
                    />
                  );
                })}
              </AppCard>
            ))
          )}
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
  title: { fontSize: 22, fontWeight: "800" },
  keyLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.55,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 14,
  },
  hScrollRow: { gap: 8, paddingBottom: 4 },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  exportRow: { flexDirection: "row", gap: 10 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginTop: 6,
    marginBottom: 10,
  },
  previewHeading: {
    fontSize: 13.5,
    fontWeight: "800",
    marginBottom: 4,
  },
});
