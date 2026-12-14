import { useAppTheme } from "@/context/SettingsContext";
import { useEffect, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";

export function AmpereZoneBar({
  dryRunAmp,
  runningAmp,
  highAmp,
}: {
  dryRunAmp: number;
  runningAmp: number;
  highAmp: number;
}) {
  const { colors } = useAppTheme();
  const [dryPos] = useState(() => new Animated.Value(0));
  const [runPos] = useState(() => new Animated.Value(0));
  const [highPos] = useState(() => new Animated.Value(0));
  const maxScale = Math.max(highAmp * 1.28, runningAmp * 1.6, 1);

  useEffect(() => {
    const animate = (val: Animated.Value, amp: number) =>
      Animated.timing(val, {
        toValue: Math.min(96, Math.max(4, (amp / maxScale) * 100)),
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      });

    Animated.parallel([
      animate(dryPos, dryRunAmp),
      animate(runPos, runningAmp),
      animate(highPos, highAmp),
    ]).start();
  }, [dryRunAmp, runningAmp, highAmp, maxScale, dryPos, runPos, highPos]);

  const toPct = (anim: Animated.Value) =>
    anim.interpolate({ inputRange: [0, 100], outputRange: ["0%", "100%"] });

  return (
    <View style={styles.wrap}>
      <View style={styles.track}>
        <View style={{ flex: 32, backgroundColor: "#EF4444" }} />
        <View style={{ flex: 36, backgroundColor: "#10B981" }} />
        <View style={{ flex: 17, backgroundColor: "#F59E0B" }} />
        <View style={{ flex: 15, backgroundColor: "#B91C1C" }} />
        <Animated.View style={[styles.marker, { left: toPct(dryPos), borderColor: "#EF4444" }]} />
        <Animated.View style={[styles.marker, { left: toPct(runPos), borderColor: "#10B981" }]} />
        <Animated.View style={[styles.marker, { left: toPct(highPos), borderColor: "#F59E0B" }]} />
      </View>
      <View style={styles.legendRow}>
        <Text style={[styles.legendText, { color: "#EF4444" }]}>Dry: {dryRunAmp}A</Text>
        <Text style={[styles.legendText, { color: "#10B981" }]}>Run: ~{runningAmp}A</Text>
        <Text style={[styles.legendText, { color: "#F59E0B" }]}>High: {highAmp}A</Text>
      </View>
      <Text style={{ color: colors.textMuted, fontSize: 10.5, marginTop: 2 }}>
        Red: Dry-Run Trip • Green: Normal Safe • Amber: Surge Buffer • Crimson: Overload
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: 6, marginBottom: 12 },
  track: { height: 12, borderRadius: 99, flexDirection: "row", overflow: "visible", position: "relative" },
  marker: { position: "absolute", top: -4, marginLeft: -6, width: 12, height: 20, borderRadius: 6, backgroundColor: "#FFFFFF", borderWidth: 2.5, elevation: 3 },
  legendRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 8 },
  legendText: { fontSize: 11.5, fontWeight: "800", fontVariant: ["tabular-nums"] },
});
