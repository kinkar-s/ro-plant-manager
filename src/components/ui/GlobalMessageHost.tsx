import { Ionicons } from "@expo/vector-icons";
import { useState, useSyncExternalStore, type ComponentProps } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useAppTheme, useI18n } from "@/context/SettingsContext";
import {
  dismissMessage,
  getActiveMessage,
  runConfirmation,
  subscribeToMessages,
  type MessageTone,
} from "@/utils/alerts";

export function GlobalMessageHost() {
  const message = useSyncExternalStore(
    subscribeToMessages,
    getActiveMessage,
    getActiveMessage,
  );
  const { colors, isDark } = useAppTheme();
  const { t } = useI18n();
  const [confirmingMessageId, setConfirmingMessageId] = useState<number | null>(null);

  if (!message) return null;
  const confirming = message.id === confirmingMessageId;

  const toneColor = {
    success: colors.success,
    warning: colors.warning,
    error: colors.danger,
    info: colors.primary,
  }[message.tone];
  const toneBackground = {
    success: colors.successSoft,
    warning: colors.warningSoft,
    error: colors.dangerSoft,
    info: colors.primarySoft,
  }[message.tone];
  const icons: Record<MessageTone, ComponentProps<typeof Ionicons>["name"]> = {
    success: "checkmark-circle",
    warning: "warning",
    error: "close-circle",
    info: "information-circle",
  };
  const icon = icons[message.tone];
  const isConfirmation = Boolean(message.confirmation);

  const handleConfirm = () => {
    setConfirmingMessageId(message.id);
    void runConfirmation(message.id).finally(() => setConfirmingMessageId(null));
  };

  return (
    <Modal
      visible
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!confirming) dismissMessage(message.id);
      }}
    >
      <View style={styles.backdrop}>
        <View
          accessibilityRole="alert"
          accessibilityViewIsModal
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: colors.shadow,
              ...(isDark ? styles.darkShadow : styles.lightShadow),
            },
          ]}
        >
          <View style={[styles.iconBadge, { backgroundColor: toneBackground }]}>
            <Ionicons name={icon} size={32} color={toneColor} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>{message.title}</Text>
          <Text style={[styles.message, { color: colors.textMuted }]}>
            {message.message}
          </Text>

          {isConfirmation ? (
            <View style={styles.buttonRow}>
              <Pressable
                accessibilityRole="button"
                disabled={confirming}
                onPress={() => dismissMessage(message.id)}
                style={[
                  styles.button,
                  styles.secondaryButton,
                  { borderColor: colors.border, backgroundColor: colors.surfaceMuted },
                  confirming && styles.disabledButton,
                ]}
              >
                <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
                  {message.confirmation?.cancelLabel ?? t("cancel")}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={confirming}
                onPress={handleConfirm}
                style={[
                  styles.button,
                  { backgroundColor: colors.danger },
                  confirming && styles.disabledButton,
                ]}
              >
                {confirming ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    {message.confirmation?.confirmLabel ?? t("confirm")}
                  </Text>
                )}
              </Pressable>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => dismissMessage(message.id)}
              style={[styles.button, styles.okButton, { backgroundColor: toneColor }]}
            >
              <Text style={styles.primaryButtonText}>{t("ok")}</Text>
            </Pressable>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(3, 12, 22, 0.62)",
    alignItems: "center",
    justifyContent: "center",
    padding: 22,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
  },
  lightShadow: {
    shadowOpacity: 0.2,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  darkShadow: {
    shadowOpacity: 0.45,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 12 },
    elevation: 10,
  },
  iconBadge: {
    width: 62,
    height: 62,
    borderRadius: 31,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    textAlign: "center",
    marginBottom: 8,
  },
  message: {
    fontSize: 15,
    lineHeight: 22,
    textAlign: "center",
    marginBottom: 22,
  },
  buttonRow: {
    width: "100%",
    flexDirection: "row",
    gap: 10,
  },
  button: {
    minHeight: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: "700",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  okButton: {
    width: "100%",
  },
  disabledButton: {
    opacity: 0.65,
  },
});
