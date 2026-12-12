import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { getCardShadow } from "../../constants/theme";
import { useAppTheme } from "../../context/SettingsContext";

export function AppScreen({
  children,
  scrollable = true,
  contentStyle,
}: {
  children: React.ReactNode;
  scrollable?: boolean;
  contentStyle?: ViewStyle;
}) {
  const { colors } = useAppTheme();

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      {scrollable ? (
        <ScrollView
          contentContainerStyle={[styles.scrollContent, contentStyle]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fill, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function AppCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  const { colors, isDark } = useAppTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surface },
        getCardShadow(colors, isDark),
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function HeroBanner({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  const { colors, isDark } = useAppTheme();
  return (
    <View
      style={[
        styles.hero,
        { backgroundColor: isDark ? colors.primaryDark : colors.primary },
        !isDark && {
          shadowColor: colors.primaryDark,
          shadowOpacity: 0.22,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
          elevation: 5,
        },
      ]}
    >
      <Text style={[styles.heroEyebrow, { color: colors.heroSubtext }]}>
        {eyebrow}
      </Text>
      <Text style={styles.heroTitle}>{title}</Text>
      <Text style={[styles.heroSub, { color: colors.heroSubtext }]}>
        {subtitle}
      </Text>
    </View>
  );
}

export function IconCircle({
  icon,
  variant = "soft",
  size = 42,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  variant?: "soft" | "solid";
  size?: number;
  onPress?: () => void;
}) {
  const { colors } = useAppTheme();
  const bg = variant === "solid" ? colors.primary : colors.primarySoft;
  const iconColor = variant === "solid" ? colors.onPrimary : colors.primary;

  const content = (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name={icon} size={Math.round(size * 0.48)} color={iconColor} />
    </View>
  );

  return onPress ? <Pressable onPress={onPress}>{content}</Pressable> : content;
}

export function StatusPill({
  label,
  tone = "success",
}: {
  label: string;
  tone?: "success" | "warning" | "danger" | "neutral";
}) {
  const { colors } = useAppTheme();
  const bg =
    tone === "success"
      ? colors.successSoft
      : tone === "warning"
        ? colors.warningSoft
        : tone === "danger"
          ? colors.dangerSoft
          : colors.surfaceMuted;
  const textColor =
    tone === "success"
      ? colors.success
      : tone === "warning"
        ? colors.warning
        : tone === "danger"
          ? colors.danger
          : colors.textMuted;

  return (
    <View style={[styles.pill, { backgroundColor: bg }]}>
      <Text style={[styles.pillText, { color: textColor }]}>{label}</Text>
    </View>
  );
}

export function AppButton({
  label,
  onPress,
  loading = false,
  variant = "primary",
}: {
  label: string;
  onPress: () => void;
  loading?: boolean;
  variant?: "primary" | "outline" | "danger";
}) {
  const { colors } = useAppTheme();

  const bg =
    variant === "primary"
      ? colors.primary
      : variant === "danger"
        ? colors.danger
        : "transparent";
  const textColor = variant === "outline" ? colors.primary : "#FFFFFF";
  const borderColor = variant === "outline" ? colors.primary : "transparent";

  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor:
            pressed && variant === "primary" ? colors.primaryDark : bg,
          borderColor,
          borderWidth: variant === "outline" ? 1.5 : 0,
        },
        loading && { opacity: 0.65 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[styles.buttonText, { color: textColor }]}>{label}</Text>
      )}
    </Pressable>
  );
}

export function AppInput({
  label,
  ...props
}: TextInputProps & { label: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.inputWrap}>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={[
          styles.input,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            color: colors.text,
          },
        ]}
        {...props}
      />
    </View>
  );
}

export function SelectChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  const { colors } = useAppTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
        },
      ]}
    >
      <Text
        style={{
          color: selected ? colors.onPrimary : colors.text,
          fontWeight: "700",
          fontSize: 13,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fill: { flex: 1, padding: 16 },
  scrollContent: { padding: 16, paddingBottom: 40 },
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  hero: {
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
  },
  heroEyebrow: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
    marginTop: 4,
  },
  heroSub: {
    fontSize: 13,
    marginTop: 4,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  button: {
    height: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  buttonText: { fontSize: 15, fontWeight: "800" },
  inputWrap: { marginBottom: 14 },
  label: { fontSize: 13, fontWeight: "700", marginBottom: 6 },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
  },
});
