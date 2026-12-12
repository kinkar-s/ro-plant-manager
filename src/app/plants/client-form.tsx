import {
    AppButton,
    AppCard,
    AppInput,
    AppScreen,
    SelectChip,
    StatusPill,
} from "@/components/ui/BaseUI";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
    createClient,
    getAllClients,
    getLocationsByClient,
    updateClient,
} from "@/services/assetService";
import { ClientType, Location, RecordStatus } from "@/types/models";
import { showNotice } from "@/utils/alerts";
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

const CLIENT_TYPES: ClientType[] = [
  "Temple",
  "School",
  "Hospital",
  "Office",
  "Factory",
  "Residential Society",
  "Other",
];

export default function ClientFormScreen() {
  const { clientId } = useLocalSearchParams<{ clientId?: string }>();
  const isEdit = Boolean(clientId);

  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  const [clientName, setClientName] = useState("");
  const [clientType, setClientType] = useState<ClientType>("Temple");
  const [contactPerson, setContactPerson] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [address, setAddress] = useState("");
  const [status, setStatus] = useState<RecordStatus>("active");
  const [locations, setLocations] = useState<Location[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!isEdit || !clientId) return;
      const load = async () => {
        setLoading(true);
        try {
          const [allClients, locs] = await Promise.all([
            getAllClients(),
            getLocationsByClient(clientId),
          ]);
          const found = allClients.find((c) => c.clientId === clientId);
          if (found) {
            setClientName(found.clientName);
            setClientType(found.clientType);
            setContactPerson(found.contactPerson);
            setContactNumber(found.contactNumber);
            setAddress(found.address ?? "");
            setStatus(found.status);
          }
          setLocations(locs);
        } finally {
          setLoading(false);
        }
      };
      void load();
    }, [isEdit, clientId]),
  );

  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") return <Redirect href="/(tabs)/home" />;

  const handleSave = async () => {
    if (!clientName.trim() || !contactPerson.trim() || !contactNumber.trim()) {
      showNotice(t("clients"), t("errRequiredField"), "warning");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        clientName,
        clientType,
        contactPerson,
        contactNumber,
        address,
        status,
      };
      if (isEdit && clientId) {
        await updateClient(clientId, payload, session);
      } else {
        await createClient(payload, session);
      }
      showNotice(t("clients"), t("savedSuccessfully"), "success");
      router.back();
    } catch {
      showNotice(t("clients"), t("errNetworkLogin"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppScreen>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>
          {isEdit ? t("editClient") : t("addClient")}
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
        <>
          <AppCard>
            <AppInput
              label={t("clientName")}
              value={clientName}
              onChangeText={setClientName}
              placeholder="e.g. Shree Swaminarayan Mandir"
            />

            <Text style={[styles.label, { color: colors.text }]}>
              {t("clientType")}
            </Text>
            <View style={styles.chipsRow}>
              {CLIENT_TYPES.map((ct) => (
                <SelectChip
                  key={ct}
                  label={ct}
                  selected={clientType === ct}
                  onPress={() => setClientType(ct)}
                />
              ))}
            </View>

            <AppInput
              label={t("contactPerson")}
              value={contactPerson}
              onChangeText={setContactPerson}
              placeholder="Contact name"
            />

            <AppInput
              label={t("contactNumber")}
              value={contactNumber}
              onChangeText={(v) =>
                setContactNumber(v.replace(/\D/g, "").slice(0, 10))
              }
              placeholder="10-digit phone number"
              keyboardType="number-pad"
              maxLength={10}
            />

            <AppInput
              label={t("address")}
              value={address}
              onChangeText={setAddress}
              placeholder="Street / Area (Optional)"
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

            <AppButton
              label={t("save")}
              onPress={handleSave}
              loading={saving}
            />
          </AppCard>

          {/* Locations belonging to this Client (when editing) */}
          {isEdit && clientId ? (
            <View style={{ marginTop: 8 }}>
              <View style={styles.locHeader}>
                <Text style={[styles.sectionTitle, { color: colors.text }]}>
                  {t("locations")} ({locations.length})
                </Text>
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/plants/location-form",
                      params: { clientId, clientName },
                    } as never)
                  }
                >
                  <Text
                    style={{
                      color: colors.primary,
                      fontWeight: "800",
                      fontSize: 13,
                    }}
                  >
                    + {t("addLocation")}
                  </Text>
                </Pressable>
              </View>

              {locations.length === 0 ? (
                <AppCard>
                  <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                    {t("noLocationsYet")}
                  </Text>
                </AppCard>
              ) : (
                locations.map((loc) => (
                  <Pressable
                    key={loc.locationId}
                    onPress={() =>
                      router.push({
                        pathname: "/plants/location-form",
                        params: {
                          locationId: loc.locationId,
                          clientId: loc.clientId,
                          clientName: loc.clientName,
                        },
                      } as never)
                    }
                  >
                    <AppCard style={styles.locCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.locTitle, { color: colors.text }]}>
                          {loc.locationName}
                        </Text>
                        <Text
                          style={{
                            color: colors.textMuted,
                            fontSize: 12,
                            marginTop: 2,
                          }}
                        >
                          {loc.locationCode} • {loc.city}, {loc.state}
                        </Text>
                      </View>
                      <StatusPill
                        label={
                          loc.status === "active" ? t("active") : t("inactive")
                        }
                        tone={loc.status === "active" ? "success" : "danger"}
                      />
                    </AppCard>
                  </Pressable>
                ))
              )}
            </View>
          ) : null}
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
    marginBottom: 16,
  },
  backBtn: { padding: 6 },
  title: { fontSize: 22, fontWeight: "800" },
  label: { fontSize: 13, fontWeight: "700", marginBottom: 8 },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 16,
  },
  locHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: "800" },
  locCard: { flexDirection: "row", alignItems: "center", gap: 10, padding: 14 },
  locTitle: { fontSize: 14, fontWeight: "800" },
});
