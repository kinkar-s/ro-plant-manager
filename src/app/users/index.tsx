import {
    AppButton,
    AppCard,
    IconCircle,
    SelectChip,
    StatusPill,
} from "@/components/ui/BaseUI";
import { DEFAULT_TRAINING_MODULES } from "@/constants/trainingGuideData";
import { getCardShadow } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    deleteUserAccount,
    generateRandomPin,
    getAllUsers,
    resetUserPin,
    toggleUserStatus,
    UserServiceError,
} from "@/services/userService";
import { RecordStatus, User, UserRole } from "@/types/models";
import { confirmAction, showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { Redirect, router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Pressable,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type RoleFilter = "all" | UserRole;
type StatusFilter = "all" | RecordStatus;

export default function UserManagementScreen() {
  const { session } = useAuth();
  const { colors, isDark } = useAppTheme();
  const { t } = useI18n();

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Local 0-read search & filters
  const [searchText, setSearchText] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // Reset PIN modal state
  const [pinTarget, setPinTarget] = useState<User | null>(null);
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [savingPin, setSavingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const loadUsers = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const list = await getAllUsers();
        setUsers(list);
      } catch {
        showNotice(t("userMgmtTitle"), t("errNetworkLogin"), "error");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [t],
  );

  useFocusEffect(
    useCallback(() => {
      if (session?.role !== "admin") return;
      void loadUsers();
    }, [loadUsers, session?.role]),
  );

  // KPI calculations (0 extra Firestore reads)
  const stats = useMemo(() => {
    const workers = users.filter((u) => u.role === "worker");
    const storeMgrs = users.filter((u) => u.role === "store_manager");
    return {
      workersTotal: workers.length,
      workersActive: workers.filter((u) => u.status === "active").length,
      workersInactive: workers.filter((u) => u.status === "inactive").length,
      storeTotal: storeMgrs.length,
      storeActive: storeMgrs.filter((u) => u.status === "active").length,
      storeInactive: storeMgrs.filter((u) => u.status === "inactive").length,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.mobileNumber.includes(q) ||
        (u.employeeCode ?? "").toLowerCase().includes(q)
      );
    });
  }, [users, searchText, roleFilter, statusFilter]);

  // Admin-only route guard
  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") return <Redirect href="/(tabs)/home" />;

  const roleDisplay = (role: UserRole) =>
    role === "admin"
      ? t("roleAdmin")
      : role === "store_manager"
        ? t("roleStoreManager")
        : t("roleWorker");

  const handleToggleStatus = (target: User) => {
    const isActivating = target.status === "inactive";
    confirmAction(
      isActivating ? t("activate") : t("deactivate"),
      isActivating ? t("confirmActivate") : t("confirmDeactivate"),
      isActivating ? t("activate") : t("deactivate"),
      t("cancel"),
      async () => {
        try {
          const next = await toggleUserStatus(target, session, users);
          setUsers((prev) =>
            prev.map((u) =>
              u.userId === target.userId ? { ...u, status: next } : u,
            ),
          );
        } catch (err) {
          const key =
            err instanceof UserServiceError
              ? err.translationKey
              : "errNetworkLogin";
          showNotice(t("userMgmtTitle"), t(key), "error");
        }
      },
    );
  };

  const handleDelete = (target: User) => {
    confirmAction(
      t("deleteUser"),
      t("confirmDeleteUser"),
      t("deleteUser"),
      t("cancel"),
      async () => {
        try {
          await deleteUserAccount(target, session, users);
          setUsers((prev) => prev.filter((u) => u.userId !== target.userId));
        } catch (err) {
          const key =
            err instanceof UserServiceError
              ? err.translationKey
              : "errNetworkLogin";
          showNotice(t("userMgmtTitle"), t(key), "error");
        }
      },
    );
  };

  const openPinModal = (target: User) => {
    setPinTarget(target);
    setNewPin("");
    setConfirmPin("");
    setShowPin(false);
    setPinError(null);
  };

  const handleSavePin = async () => {
    if (!pinTarget) return;
    setPinError(null);

    if (!/^\d{4}$/.test(newPin)) {
      setPinError(t("errInvalidPin"));
      return;
    }
    if (newPin !== confirmPin) {
      setPinError(t("errPinMismatch"));
      return;
    }

    setSavingPin(true);
    try {
      await resetUserPin(pinTarget, newPin, session);
      setUsers((prev) =>
        prev.map((u) =>
          u.userId === pinTarget.userId ? { ...u, pin: newPin } : u,
        ),
      );
      await Clipboard.setStringAsync(
        `RO Plant Login\nName: ${pinTarget.fullName}\nMobile: ${pinTarget.mobileNumber}\nPIN: ${newPin}`,
      );
      setPinTarget(null);
      showNotice(
        t("resetPin"),
        `${t("pinUpdatedMsg")}\n${t("copiedToClipboard")}`,
        "success",
      );
    } catch (err) {
      const key =
        err instanceof UserServiceError
          ? err.translationKey
          : "errNetworkLogin";
      setPinError(t(key));
    } finally {
      setSavingPin(false);
    }
  };

  const workersSelected = roleFilter === "worker";
  const storeSelected = roleFilter === "store_manager";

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
            onRefresh={() => void loadUsers(true)}
            tintColor={colors.primary}
          />
        }
      >
        {/* Header Bar */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t("userMgmtTitle")}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textMuted }]}>
              {t("userMgmtSubtitle")}
            </Text>
          </View>
          <IconCircle
            icon="person-add-outline"
            variant="solid"
            size={44}
            onPress={() => router.push("/users/form" as never)}
          />
        </View>

        {/* 2 KPI Cards (Matches Mockup) */}
        <View style={styles.row2}>
          <AppCard style={styles.kpiCard}>
            <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
              {t("totalWorkers")}
            </Text>
            <Text style={[styles.kpiValue, { color: colors.primary }]}>
              {String(stats.workersTotal).padStart(2, "0")}
            </Text>
            <Text style={[styles.kpiFoot, { color: colors.textMuted }]}>
              {stats.workersActive} {t("active")} • {stats.workersInactive}{" "}
              {t("inactive")}
            </Text>
          </AppCard>

          <AppCard style={styles.kpiCard}>
            <Text style={[styles.kpiLabel, { color: colors.textMuted }]}>
              {t("storeManagers")}
            </Text>
            <Text style={[styles.kpiValue, { color: colors.primary }]}>
              {String(stats.storeTotal).padStart(2, "0")}
            </Text>
            <Text style={[styles.kpiFoot, { color: colors.textMuted }]}>
              {stats.storeActive} {t("active")} • {stats.storeInactive}{" "}
              {t("inactive")}
            </Text>
          </AppCard>
        </View>

        {/* Manage Users Selector Tiles (Cobalt Blue Active Tile + Crisp White Tile) */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          {t("manageUsers")}
        </Text>
        <View style={styles.row2}>
          <Pressable
            onPress={() => setRoleFilter(workersSelected ? "all" : "worker")}
            style={[
              styles.roleTile,
              {
                backgroundColor:
                  workersSelected || roleFilter === "all"
                    ? colors.primary
                    : colors.surface,
              },
              getCardShadow(colors, isDark),
            ]}
          >
            <Ionicons
              name="construct-outline"
              size={24}
              color={
                workersSelected || roleFilter === "all"
                  ? "#FFFFFF"
                  : colors.primary
              }
            />
            <Text
              style={[
                styles.roleTileTitle,
                {
                  color:
                    workersSelected || roleFilter === "all"
                      ? "#FFFFFF"
                      : colors.text,
                },
              ]}
            >
              {t("roleWorker")}
            </Text>
            <Text
              style={[
                styles.roleTileSub,
                {
                  color:
                    workersSelected || roleFilter === "all"
                      ? colors.heroSubtext
                      : colors.textMuted,
                },
              ]}
            >
              {t("manageTechnicians")}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              setRoleFilter(storeSelected ? "all" : "store_manager")
            }
            style={[
              styles.roleTile,
              {
                backgroundColor: storeSelected
                  ? colors.primary
                  : colors.surface,
              },
              getCardShadow(colors, isDark),
            ]}
          >
            <Ionicons
              name="storefront-outline"
              size={24}
              color={storeSelected ? "#FFFFFF" : colors.primary}
            />
            <Text
              style={[
                styles.roleTileTitle,
                { color: storeSelected ? "#FFFFFF" : colors.text },
              ]}
            >
              {t("storeManagers")}
            </Text>
            <Text
              style={[
                styles.roleTileSub,
                {
                  color: storeSelected ? colors.heroSubtext : colors.textMuted,
                },
              ]}
            >
              {t("manageStoreUsers")}
            </Text>
          </Pressable>
        </View>

        {/* Search Input + Quick Filter Chips */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={searchText}
            onChangeText={setSearchText}
            placeholder={t("search")}
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {searchText ? (
            <Pressable onPress={() => setSearchText("")}>
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.textMuted}
              />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <SelectChip
            label={t("allUsers")}
            selected={roleFilter === "all"}
            onPress={() => setRoleFilter("all")}
          />
          <SelectChip
            label={t("admins")}
            selected={roleFilter === "admin"}
            onPress={() =>
              setRoleFilter(roleFilter === "admin" ? "all" : "admin")
            }
          />
          <SelectChip
            label={t("active")}
            selected={statusFilter === "active"}
            onPress={() =>
              setStatusFilter(statusFilter === "active" ? "all" : "active")
            }
          />
          <SelectChip
            label={t("inactive")}
            selected={statusFilter === "inactive"}
            onPress={() =>
              setStatusFilter(statusFilter === "inactive" ? "all" : "inactive")
            }
          />
        </ScrollView>

        {/* User List Card */}
        <View style={styles.listHeader}>
          <Text
            style={[
              styles.sectionTitle,
              { color: colors.text, marginTop: 0, marginBottom: 0 },
            ]}
          >
            {t("recentUsers")} ({filteredUsers.length})
          </Text>
        </View>

        {loading ? (
          <AppCard>
            <ActivityIndicator
              color={colors.primary}
              style={{ marginVertical: 16 }}
            />
          </AppCard>
        ) : filteredUsers.length === 0 ? (
          <AppCard>
            <Text
              style={{
                color: colors.textMuted,
                textAlign: "center",
                paddingVertical: 14,
              }}
            >
              {t("noUsersFound")}
            </Text>
          </AppCard>
        ) : (
          filteredUsers.map((u) => {
            const avatarIcon: keyof typeof Ionicons.glyphMap =
              u.role === "store_manager"
                ? "storefront-outline"
                : u.role === "admin"
                  ? "shield-checkmark-outline"
                  : "person-outline";

            return (
              <AppCard key={u.userId} style={styles.userCard}>
                <View style={styles.userTop}>
                  <IconCircle icon={avatarIcon} variant="soft" size={42} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.userName, { color: colors.text }]}>
                      {u.fullName}
                    </Text>
                    <Text
                      style={[styles.userMeta, { color: colors.textMuted }]}
                    >
                      {u.employeeCode ? `${u.employeeCode} • ` : ""}
                      {u.mobileNumber} • {roleDisplay(u.role)}
                    </Text>
                    {u.role === "worker" ? (
                      <Text
                        style={[styles.workerMeta, { color: colors.primary }]}
                      >
                        {t("plantsAssigned")}: {u.assignedPlantIds?.length ?? 0}{" "}
                        • {t("trainingProgress")}:{" "}
                        {u.completedTrainingModuleIds?.length ?? 0}/
                        {DEFAULT_TRAINING_MODULES.length}
                      </Text>
                    ) : null}
                  </View>
                  <StatusPill
                    label={u.status === "active" ? t("active") : t("inactive")}
                    tone={u.status === "active" ? "success" : "danger"}
                  />
                </View>

                {/* Quick Action Row */}
                <View
                  style={[styles.actionRow, { borderTopColor: colors.divider }]}
                >
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/users/form",
                        params: { userId: u.userId },
                      } as never)
                    }
                    style={styles.smallAction}
                  >
                    <Ionicons
                      name="create-outline"
                      size={16}
                      color={colors.primary}
                    />
                    <Text
                      style={[
                        styles.smallActionText,
                        { color: colors.primary },
                      ]}
                    >
                      {t("editUser")}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => openPinModal(u)}
                    style={styles.smallAction}
                  >
                    <Ionicons
                      name="key-outline"
                      size={16}
                      color={colors.accent}
                    />
                    <Text
                      style={[styles.smallActionText, { color: colors.accent }]}
                    >
                      {t("resetPin")}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleToggleStatus(u)}
                    style={styles.smallAction}
                  >
                    <Ionicons
                      name="power-outline"
                      size={16}
                      color={
                        u.status === "active" ? colors.warning : colors.success
                      }
                    />
                    <Text
                      style={[
                        styles.smallActionText,
                        {
                          color:
                            u.status === "active"
                              ? colors.warning
                              : colors.success,
                        },
                      ]}
                    >
                      {u.status === "active" ? t("deactivate") : t("activate")}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleDelete(u)}
                    style={styles.smallAction}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={16}
                      color={colors.danger}
                    />
                  </Pressable>
                </View>
              </AppCard>
            );
          })
        )}
      </ScrollView>

      {/* Reset 4-Digit PIN Modal */}
      <Modal
        visible={Boolean(pinTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setPinTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {t("resetPin")}
              </Text>
              <Pressable onPress={() => setPinTarget(null)}>
                <Ionicons name="close" size={22} color={colors.textMuted} />
              </Pressable>
            </View>

            {pinTarget ? (
              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: 13,
                  marginBottom: 14,
                }}
              >
                {pinTarget.fullName} • {pinTarget.mobileNumber}
              </Text>
            ) : null}

            <View style={styles.pinHeaderRow}>
              <Text style={[styles.fieldLabel, { color: colors.text }]}>
                {t("newPin")}
              </Text>
              <Pressable
                onPress={() => {
                  const rnd = generateRandomPin();
                  setNewPin(rnd);
                  setConfirmPin(rnd);
                  setShowPin(true);
                  setPinError(null);
                }}
                style={styles.randomBtn}
              >
                <Ionicons
                  name="shuffle-outline"
                  size={15}
                  color={colors.primary}
                />
                <Text
                  style={{
                    color: colors.primary,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                >
                  {t("generatePin")}
                </Text>
              </Pressable>
            </View>

            <View style={styles.pinInputRow}>
              <TextInput
                value={newPin}
                onChangeText={(v) => {
                  setNewPin(v.replace(/\D/g, "").slice(0, 4));
                  setPinError(null);
                }}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry={!showPin}
                placeholder="••••"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.modalInput,
                  {
                    flex: 1,
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
              <Pressable
                onPress={() => setShowPin((p) => !p)}
                style={[
                  styles.eyeBtn,
                  {
                    backgroundColor: colors.surfaceMuted,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={showPin ? "eye-off-outline" : "eye-outline"}
                  size={20}
                  color={colors.textMuted}
                />
              </Pressable>
            </View>

            <Text
              style={[styles.fieldLabel, { color: colors.text, marginTop: 12 }]}
            >
              {t("confirmPin")}
            </Text>
            <TextInput
              value={confirmPin}
              onChangeText={(v) => {
                setConfirmPin(v.replace(/\D/g, "").slice(0, 4));
                setPinError(null);
              }}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry={!showPin}
              placeholder="••••"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />

            {pinError ? (
              <Text
                style={{
                  color: colors.danger,
                  fontSize: 12,
                  fontWeight: "700",
                  marginTop: 8,
                }}
              >
                {pinError}
              </Text>
            ) : null}

            <View style={{ marginTop: 16 }}>
              <AppButton
                label={t("updatePin")}
                onPress={handleSavePin}
                loading={savingPin}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 16, paddingBottom: 40 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  backBtn: { padding: 6 },
  title: { fontSize: 22, fontWeight: "800" },
  subtitle: { fontSize: 13, marginTop: 2 },
  row2: { flexDirection: "row", gap: 12, marginBottom: 12 },
  kpiCard: { flex: 1, marginBottom: 0, paddingVertical: 14 },
  kpiLabel: { fontSize: 12, fontWeight: "600" },
  kpiValue: { fontSize: 28, fontWeight: "800", marginVertical: 4 },
  kpiFoot: { fontSize: 11 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "800",
    marginTop: 6,
    marginBottom: 10,
  },
  roleTile: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: "center",
  },
  roleTileTitle: { fontSize: 15, fontWeight: "800", marginTop: 8 },
  roleTileSub: { fontSize: 11, marginTop: 2, textAlign: "center" },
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
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  userCard: { padding: 14, marginBottom: 10 },
  userTop: { flexDirection: "row", alignItems: "center", gap: 12 },
  userName: { fontSize: 15, fontWeight: "800" },
  userMeta: { fontSize: 12, marginTop: 2 },
  workerMeta: { fontSize: 11, fontWeight: "700", marginTop: 4 },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    marginTop: 12,
    paddingTop: 10,
  },
  smallAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 2,
  },
  smallActionText: { fontSize: 12, fontWeight: "700" },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(8, 19, 30, 0.55)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: { borderRadius: 18, borderWidth: 1, padding: 18 },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  modalTitle: { fontSize: 18, fontWeight: "800" },
  pinHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  fieldLabel: { fontSize: 13, fontWeight: "700", marginBottom: 6 },
  randomBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  pinInputRow: { flexDirection: "row", gap: 8 },
  modalInput: {
    height: 48,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 18,
    letterSpacing: 6,
  },
  eyeBtn: {
    width: 48,
    height: 48,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
