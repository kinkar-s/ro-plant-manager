import {
    AppButton,
    AppCard,
    AppInput,
    AppScreen,
} from "@/components/ui/BaseUI";
import { BrandLoginHeader } from "@/components/branding/BrandLoginHeader";
import { type TranslationKey } from "@/constants/i18n";
import { BRAND_INFO } from "@/constants/branding";
import { useAuth } from "@/context/AuthContext";
import { useAppTheme, useI18n } from "@/context/SettingsContext";
import { AuthError } from "@/services/authService";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
    KeyboardAvoidingView,
    Linking,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

export default function LoginScreen() {
  const { colors, isDark, setThemeMode } = useAppTheme();
  const { t } = useI18n();
  const { login } = useAuth();

  const [mobile, setMobile] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorKey, setErrorKey] = useState<TranslationKey | null>(null);

  const handleLogin = async () => {
    setErrorKey(null);
    setSubmitting(true);
    try {
      await login(mobile, pin);
      router.replace("/(tabs)/home");
    } catch (err) {
      if (err instanceof AuthError) {
        setErrorKey(err.translationKey);
      } else {
        setErrorKey("errNetworkLogin");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppScreen scrollable contentStyle={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        {/* Top Bar: Language Pills + Quick Theme Toggle */}
        <View style={styles.topBar}>
          <Pressable
            onPress={() => void setThemeMode(isDark ? "light" : "dark")}
            style={[
              styles.themeBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name={isDark ? "sunny-outline" : "moon-outline"}
              size={20}
              color={colors.primary}
            />
          </Pressable>
        </View>

        {/* Brand Header */}
        <BrandLoginHeader />

        {/* Login Form Card */}
        <AppCard>
          <AppInput
            label={t("mobileNumber")}
            value={mobile}
            onChangeText={(val) => {
              setMobile(val.replace(/\D/g, "").slice(0, 10));
              setErrorKey(null);
            }}
            placeholder={t("mobilePlaceholder")}
            keyboardType="number-pad"
            maxLength={10}
          />

          <Text style={[styles.label, { color: colors.text }]}>
            {t("pinLabel")}
          </Text>
          <View style={styles.pinRow}>
            <TextInput
              value={pin}
              onChangeText={(val) => {
                setPin(val.replace(/\D/g, "").slice(0, 4));
                setErrorKey(null);
              }}
              placeholder="••••"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry={!showPin}
              style={[
                styles.pinInput,
                {
                  backgroundColor: colors.surfaceMuted,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
            <Pressable
              onPress={() => setShowPin((prev) => !prev)}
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
                size={22}
                color={colors.textMuted}
              />
            </Pressable>
          </View>

          {errorKey ? (
            <View
              style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}
            >
              <Text style={[styles.errorText, { color: colors.danger }]}>
                {t(errorKey)}
              </Text>
            </View>
          ) : null}

          <View style={{ marginTop: 18 }}>
            <AppButton
              label={t("loginButton")}
              onPress={handleLogin}
              loading={submitting}
            />
          </View>

          <Text style={[styles.helper, { color: colors.textMuted }]}>
            {t("forgotPinHelp")}
          </Text>
        </AppCard>

        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Visit Seva Portal at dadabhagwan.org"
          onPress={() => void Linking.openURL(BRAND_INFO.websiteUrl)}
          style={({ pressed }) => [
            styles.portalLink,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={[styles.portalLinkText, { color: colors.textMuted }]}>
            Seva Portal • dadabhagwan.org
          </Text>
        </Pressable>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: "center" },
  topBar: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    marginBottom: 24,
    gap: 8,
  },
  themeBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  label: { fontSize: 13, fontWeight: "700", marginBottom: 6 },
  pinRow: { flexDirection: "row", alignItems: "center", gap: 8 },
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
  errorBox: { padding: 10, borderRadius: 10, marginTop: 14 },
  errorText: { fontSize: 13, fontWeight: "700" },
  helper: { textAlign: "center", fontSize: 12, marginTop: 16 },
  portalLink: { alignItems: "center", marginTop: 20, paddingVertical: 8 },
  portalLinkText: { fontSize: 12, fontWeight: "700" },
});
