import {
  CardAccentName,
  getCardAccents,
  getCardShadow,
} from "@/constants/theme";
import { useAppTheme } from "@/context/SettingsContext";
import { Ionicons } from "@expo/vector-icons";
import { triggerTapHaptic } from "@/utils/haptics";
import React, { useState } from "react";
import {
  ActivityIndicator,
  AccessibilityInfo,
  Animated,
  Pressable,
  PressableStateCallbackType,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export function TactilePressable({
  children,
  onPress,
  disabled,
  style,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle> | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>);
}) {
  const [scale] = useState(() => new Animated.Value(1));
  const [reduceMotion, setReduceMotion] = useState(false);

  React.useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => setReduceMotion(false));
  }, []);

  const animateTo = (toValue: number) => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      speed: 35,
      bounciness: 4,
    }).start();
  };

  return (
    <Pressable
      disabled={disabled || !onPress}
      onPress={onPress}
      onPressIn={() => {
        triggerTapHaptic();
        animateTo(0.96);
      }}
      onPressOut={() => animateTo(1)}
      style={style}
    >
      <Animated.View
        style={{
          width: "100%",
          height: "100%",
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          transform: [{ scale }],
        }}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}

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
        {
          backgroundColor: colors.surface,
          ...(isDark ? { borderColor: colors.border, borderWidth: 1 } : {}),
        },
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

/**
 * Global Horizontal KPI Card — compact space-saving layout with colored icon,
 * tappable navigation, and optional red-flag alert badge.
 */
export function CompactKpiCard({
  label,
  value,
  icon,
  accent = "blue",
  alertFlag = false,
  onPress,
}: {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent?: CardAccentName;
  alertFlag?: boolean;
  onPress?: () => void;
}) {
  const { colors, isDark } = useAppTheme();
  const activeAccent = getCardAccents(isDark)[alertFlag ? "rose" : accent];

  return (
    <TactilePressable
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        styles.compactKpi,
        {
          backgroundColor: activeAccent.cardBg,
          borderColor: alertFlag ? activeAccent.iconBg : activeAccent.border,
          borderWidth: alertFlag ? 1.5 : 1,
          opacity: pressed && onPress ? 0.85 : 1,
        },
        !isDark && {
          shadowColor: colors.shadow,
          shadowOpacity: 0.06,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 3 },
          elevation: 2,
        },
      ]}
    >
      {alertFlag ? (
        <View
          style={[
            styles.redFlagBadge,
            { backgroundColor: activeAccent.iconBg },
          ]}
        >
          <Ionicons name="flag" size={10} color="#FFFFFF" />
        </View>
      ) : null}

      <View
        style={[styles.kpiIconBox, { backgroundColor: activeAccent.iconBg }]}
      >
        <Ionicons name={icon} size={20} color={activeAccent.iconColor} />
      </View>

      <View style={styles.kpiTextCol}>
        <Text
          style={[
            styles.compactKpiVal,
            { color: activeAccent.valueColor, fontVariant: ["tabular-nums"] },
          ]}
          numberOfLines={1}
        >
          {value}
        </Text>
        <Text
          style={[styles.compactKpiLabel, { color: colors.textMuted }]}
          numberOfLines={2}
        >
          {label}
        </Text>
      </View>
    </TactilePressable>
  );
}

/**
 * Distinct Module Launcher Card for Quick Actions — accented icon tile,
 * title + 1-line subtitle, and right chevron arrow.
 */
export function QuickActionCard({
  title,
  subtitle,
  icon,
  accent = "blue",
  onPress,
}: {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent?: CardAccentName;
  onPress: () => void;
}) {
  const { colors, isDark } = useAppTheme();
  const palette = getCardAccents(isDark)[accent];

  return (
    <TactilePressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.qaCard,
        {
          backgroundColor: pressed ? palette.cardBg : colors.surface,
          borderColor: palette.border,
          borderLeftColor: palette.iconBg,
        },
        getCardShadow(colors, isDark),
      ]}
    >
      <View style={[styles.qaIconBox, { backgroundColor: palette.badgeBg }]}>
        <Ionicons name={icon} size={22} color={palette.iconBg} />
      </View>

      <View style={{ flex: 1 }}>
        <Text
          style={[styles.qaTitle, { color: colors.text }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        <Text
          style={[styles.qaSub, { color: colors.textMuted }]}
          numberOfLines={1}
        >
          {subtitle}
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color={palette.iconBg} />
    </TactilePressable>
  );
}

/**
 * Global Vertical Key/Value Display — clearly separates Key (muted, tracked)
 * from Value (larger, bold, high-contrast).
 */
export function InfoField({
  label,
  value,
  accentValue = false,
}: {
  label: string;
  value: string;
  accentValue?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <View style={styles.infoField}>
      <Text style={[styles.globalKeyText, { color: colors.textMuted }]}>
        {label}
      </Text>
      <Text
        style={[
          styles.globalValueText,
          { color: accentValue ? colors.primary : colors.text },
        ]}
      >
        {value || "—"}
      </Text>
    </View>
  );
}

/**
 * Global Horizontal Key/Value Row — ideal for summary & reading cards.
 */
export function KeyValueRow({
  label,
  value,
  valueColor,
  showDivider = true,
}: {
  label: string;
  value: string;
  valueColor?: string;
  showDivider?: boolean;
}) {
  const { colors } = useAppTheme();
  return (
    <View
      style={[
        styles.kvRow,
        showDivider && {
          borderBottomWidth: 1,
          borderBottomColor: colors.divider,
        },
      ]}
    >
      <Text style={[styles.kvKey, { color: colors.textMuted }]}>{label}</Text>
      <Text
        style={[
          styles.kvVal,
          { color: valueColor ?? colors.text, fontVariant: ["tabular-nums"] },
        ]}
      >
        {value || "—"}
      </Text>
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
    <TactilePressable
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
    </TactilePressable>
  );
}

export function AppInput({
  label,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { label: string }) {
  const { colors } = useAppTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.inputWrap}>
      <Text
        style={[
          styles.globalKeyText,
          { color: focused ? colors.primary : colors.textMuted },
        ]}
      >
        {label}
      </Text>
      <TextInput
        placeholderTextColor={colors.textMuted}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          {
            backgroundColor: colors.inputBg,
            borderColor: focused ? colors.primary : colors.border,
            borderWidth: focused ? 1.5 : 1,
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
  // Compact Horizontal KPI Card
  compactKpi: {
    width: "48.2%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 11,
    position: "relative",
  },
  redFlagBadge: {
    position: "absolute",
    top: -6,
    right: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  kpiIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  kpiTextCol: { flex: 1 },
  compactKpiVal: {
    fontSize: 21,
    fontWeight: "800",
    lineHeight: 24,
  },
  compactKpiLabel: {
    fontSize: 11.5,
    fontWeight: "700",
    marginTop: 1,
  },
  // Quick Action Module Launcher Card
  qaCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderLeftWidth: 4,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  qaIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  qaTitle: {
    fontSize: 15,
    fontWeight: "800",
  },
  qaSub: {
    fontSize: 12,
    marginTop: 2,
  },
  // Global Key / Value Hierarchy
  globalKeyText: {
    fontSize: 11.5,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.55,
    marginBottom: 5,
  },
  globalValueText: {
    fontSize: 16,
    fontWeight: "700",
  },
  infoField: {
    paddingVertical: 8,
  },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 9,
    gap: 12,
  },
  kvKey: {
    fontSize: 12.5,
    fontWeight: "600",
    flex: 1,
  },
  kvVal: {
    fontSize: 14.5,
    fontWeight: "800",
    textAlign: "right",
  },
  // Buttons & Inputs
  button: {
    height: 50,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  buttonText: { fontSize: 15, fontWeight: "800" },
  inputWrap: { marginBottom: 15 },
  input: {
    height: 50,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15.5,
    fontWeight: "600",
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1,
  },
});
