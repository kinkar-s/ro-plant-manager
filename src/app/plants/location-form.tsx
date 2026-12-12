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
    createLocation,
    getAllClients,
    getAllLocations,
    updateLocation,
} from "@/services/assetService";
import { Client, RecordStatus } from "@/types/models";
import { showNotice } from "@/utils/alerts";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function LocationFormScreen() {
  const params = useLocalSearchParams<{
    locationId?: string;
    clientId?: string;
    clientName?: string;
  }>();
  const isEdit = Boolean(params.locationId);

  const { session } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useI18n();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [clients, setClients] = useState<Client[]>([]);
  const [selectedClientId, setSelectedClientId] = useState(
    params.clientId ?? "",
  );
  const [selectedClientName, setSelectedClientName] = useState(
    params.clientName ?? "",
  );
  const [locationName, setLocationName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Gujarat");
  const [status, setStatus] = useState<RecordStatus>("active");

  useEffect(() => {
    const load = async () => {
      try {
        const [clientList, locList] = await Promise.all([
          getAllClients(),
          isEdit ? getAllLocations() : Promise.resolve([]),
        ]);
        setClients(clientList.filter((c) => c.status === "active"));

        if (isEdit && params.locationId) {
          const found = locList.find((l) => l.locationId === params.locationId);
          if (found) {
            setSelectedClientId(found.clientId);
            setSelectedClientName(found.clientName);
            setLocationName(found.locationName);
            setAddress(found.address);
            setCity(found.city);
            setStateName(found.state);
            setStatus(found.status);
          }
        }
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [isEdit, params.locationId]);

  if (!session) return <Redirect href="/login" />;
  if (session.role !== "admin") return <Redirect href="/(tabs)/home" />;

  const handleSave = async () => {
    if (!selectedClientId) {
      showNotice(t("locations"), t("errSelectClient"), "warning");
      return;
    }
    if (
      !locationName.trim() ||
      !address.trim() ||
      !city.trim() ||
      !stateName.trim()
    ) {
      showNotice(t("locations"), t("errRequiredField"), "warning");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        clientId: selectedClientId,
        clientName: selectedClientName,
        locationName,
        address,
        city,
        state: stateName,
        status,
      };
      if (isEdit && params.locationId) {
        await updateLocation(params.locationId, payload, session);
      } else {
        await createLocation(payload, session);
      }
      showNotice(t("locations"), t("savedSuccessfully"), "success");
      router.back();
    } catch {
      showNotice(t("locations"), t("errNetworkLogin"), "error");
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
          {isEdit ? t("editLocation") : t("addLocation")}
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
          <Text style={[styles.label, { color: colors.text }]}>
            {t("selectClient")}
          </Text>
          <View style={styles.chipsRow}>
            {clients.map((c) => (
              <SelectChip
                key={c.clientId}
                label={c.clientName}
                selected={selectedClientId === c.clientId}
                onPress={() => {
                  setSelectedClientId(c.clientId);
                  setSelectedClientName(c.clientName);
                }}
              />
            ))}
          </View>

          <AppInput
            label={t("locationName")}
            value={locationName}
            onChangeText={setLocationName}
            placeholder="e.g. Main Campus / Adalaj Site"
          />

          <AppInput
            label={t("address")}
            value={address}
            onChangeText={setAddress}
            placeholder="Building, road, landmark"
          />

          <AppInput
            label={t("city")}
            value={city}
            onChangeText={setCity}
            placeholder="e.g. Gandhinagar"
          />

          <AppInput
            label={t("state")}
            value={stateName}
            onChangeText={setStateName}
            placeholder="e.g. Gujarat"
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

          <AppButton label={t("save")} onPress={handleSave} loading={saving} />
        </AppCard>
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
});
