import {
    AppButton,
    AppCard,
    AppInput,
    AppScreen,
    SelectChip,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    createUser,
    generateRandomPin,
    getAllUsers,
    getUserById,
    updateUser,
    UserServiceError,
} from "@/services/userService";
import { RecordStatus, User, UserRole } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Modal,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

export default function UserFormScreen() {
  const { userId } = useLocalSearchParams<{ userId?: string }>();
  const isEdit = Boolean(userId);

  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [allUsers, setAllUsers] = useState<User[]>([]);

  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [role, setRole] = useState<UserRole>("worker");
  const [employeeCode, setEmployeeCode] = useState("");
  const [status, setStatus] = useState<RecordStatus>("active");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Post-create credentials modal
  const [createdInfo, setCreatedInfo] = useState<{
    fullName: string;
    mobileNumber: string;
    pin: string;
  } | null>(null);

  useEffect(() => {
    if (!isEdit || !userId) return;
    const load = async () => {
      try {
        const [u, list] = await Promise.all([
          getUserById(userId),
          getAllUsers(),
        ]);
        setAllUsers(list);
        if (u) {
          setFullName(u.fullName);
          setMobileNumber(u.mobileNumber);
          setRole(u.role);
          setEmployeeCode(u.employeeCode ?? "");
          setStatus(u.status);
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [isEdit, userId]);

  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") return <Redirect href="/(tabs)/home" />;

  const handleSave = async () => {
    setErrorMsg(null);
    setSaving(true);
    try {
      if (isEdit && userId) {
        await updateUser(
          userId,
          { fullName, mobileNumber, role, employeeCode, status },
          session,
          allUsers,
        );
        showNotice(t("editUser"), t("userUpdatedMsg"), "success");
        router.back();
      } else {
        const created = await createUser(
          { fullName, mobileNumber, pin, role, employeeCode, status },
          session,
        );
        setCreatedInfo({
          fullName: created.fullName,
          mobileNumber: created.mobileNumber,
          pin: created.pin,
        });
      }
    } catch (err) {
      if (err instanceof UserServiceError) {
        setErrorMsg(t(err.translationKey));
      } else {
        setErrorMsg(t("errNetworkLogin"));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCredentials = async () => {
    if (!createdInfo) return;
    const msg = `RO Plant Manager Login\nName: ${createdInfo.fullName}\nMobile: ${createdInfo.mobileNumber}\nPIN: ${createdInfo.pin}`;
    await Clipboard.setStringAsync(msg);
    showNotice(t("copyLoginDetails"), t("copiedToClipboard"), "success");
  };

  return (
    <AppScreen>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>
          {isEdit ? t("editUser") : t("addUser")}
        </Text>
      </View>

      {loading ? (
        <AppCard>
          <ActivityIndicator
            color={colors.primary}
            style={{ marginVertical: 20 }}
          />
        </AppCard>
      ) : (
        <AppCard>
          <AppInput
            label={t("fullName")}
            value={fullName}
            onChangeText={(v) => {
              setFullName(v);
              setErrorMsg(null);
            }}
            placeholder={t("fullNamePlaceholder")}
          />

          <AppInput
            label={t("mobileNumber")}
            value={mobileNumber}
            onChangeText={(v) => {
              setMobileNumber(v.replace(/\D/g, "").slice(0, 10));
              setErrorMsg(null);
            }}
            placeholder={t("mobilePlaceholder")}
            keyboardType="number-pad"
            maxLength={10}
          />

          {/* PIN shown ONLY on Add User (excluded on Edit per SRD v1.2) */}
          {!isEdit ? (
            <View style={{ marginBottom: 14 }}>
              <View style={styles.pinLabelRow}>
                <Text style={[styles.label, { color: colors.text }]}>
                  {t("pinLabel")}
                </Text>
                <Pressable
                  onPress={() => {
                    setPin(generateRandomPin());
                    setShowPin(true);
                    setErrorMsg(null);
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
              <View style={styles.pinRow}>
                <TextInput
                  value={pin}
                  onChangeText={(v) => {
                    setPin(v.replace(/\D/g, "").slice(0, 4));
                    setErrorMsg(null);
                  }}
                  placeholder="••••"
                  placeholderTextColor={colors.textMuted}
                  keyboardType="number-pad"
                  maxLength={4}
                  secureTextEntry={!showPin}
                  style={[
                    styles.pinInput,
                    {
                      backgroundColor: colors.surface,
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
            </View>
          ) : null}

          <Text style={[styles.label, { color: colors.text }]}>
            {t("selectRole")}
          </Text>
          <View style={styles.chipsRow}>
            <SelectChip
              label={t("roleWorker")}
              selected={role === "worker"}
              onPress={() => setRole("worker")}
            />
            <SelectChip
              label={t("roleStoreManager")}
              selected={role === "store_manager"}
              onPress={() => setRole("store_manager")}
            />
            <SelectChip
              label={t("roleAdmin")}
              selected={role === "admin"}
              onPress={() => setRole("admin")}
            />
          </View>

          <AppInput
            label={t("employeeCode")}
            value={employeeCode}
            onChangeText={setEmployeeCode}
            placeholder={t("employeeCodePlaceholder")}
            autoCapitalize="characters"
          />

          <Text style={[styles.label, { color: colors.text }]}>Status</Text>
          <View style={styles.chipsRow}>
            <SelectChip
              label={t("active")}
              selected={status === "active"}
              onPress={() => setStatus("active")}
            />
            <SelectChip
              label={t("inactive")}
              selected={status === "inactive"}
              onPress={() => setStatus("inactive")}
            />
          </View>

          {errorMsg ? (
            <View
              style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}
            >
              <Text
                style={{
                  color: colors.danger,
                  fontSize: 13,
                  fontWeight: "700",
                }}
              >
                {errorMsg}
              </Text>
            </View>
          ) : null}

          <View style={{ marginTop: 10 }}>
            <AppButton
              label={t("save")}
              onPress={handleSave}
              loading={saving}
            />
          </View>
        </AppCard>
      )}

      {/* Copy Login Details Modal after Creating a User */}
      <Modal visible={Boolean(createdInfo)} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t("userCreatedTitle")}
            </Text>
            {createdInfo ? (
              <View
                style={[
                  styles.credBox,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <Text style={{ color: colors.text, fontWeight: "700" }}>
                  {createdInfo.fullName}
                </Text>
                <Text style={{ color: colors.textMuted, marginTop: 4 }}>
                  {t("mobileNumber")}: {createdInfo.mobileNumber}
                </Text>
                <Text
                  style={{
                    color: colors.primary,
                    fontWeight: "800",
                    marginTop: 2,
                  }}
                >
                  {t("pinLabel")}: {createdInfo.pin}
                </Text>
              </View>
            ) : null}

            <AppButton
              label={t("copyLoginDetails")}
              variant="outline"
              onPress={handleCopyCredentials}
            />
            <View style={{ height: 10 }} />
            <AppButton
              label="OK"
              onPress={() => {
                setCreatedInfo(null);
                router.back();
              }}
            />
          </View>
        </View>
      </Modal>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 16,
  },
  backBtn: { padding: 6 },
  title: { fontSize: 22, fontWeight: "800" },
  label: { fontSize: 13, fontWeight: "700", marginBottom: 6 },
  pinLabelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  randomBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: 6,
  },
  pinRow: { flexDirection: "row", gap: 8 },
  pinInput: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 18,
    letterSpacing: 8,
  },
  eyeBtn: {
    width: 50,
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  errorBox: { padding: 10, borderRadius: 10, marginBottom: 12 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(8, 19, 30, 0.55)",
    justifyContent: "center",
    padding: 20,
  },
  modalCard: { borderRadius: 18, borderWidth: 1, padding: 18 },
  modalTitle: { fontSize: 18, fontWeight: "800", marginBottom: 12 },
  credBox: { padding: 14, borderRadius: 12, marginBottom: 16 },
});
