import { useAppTheme } from "@/context/SettingsContext";
import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Modal, Pressable, StyleSheet, Text, View } from "react-native";

interface FlowStage { code: string; name: string; range: string; tip: string; isReject?: boolean }
const STAGES: FlowStage[] = [
  { code: "1. RWT", name: "Raw Water Tank + Float", range: "Tank > 25% Full", tip: "Keep float cable untangled; stops dry-run automatically." },
  { code: "2. SV", name: "1\" Inlet Solenoid Valve", range: "230V AC NC (0–7 Bar)", tip: "Disconnect power before opening 4 bolts to clean grit." },
  { code: "3. RWP", name: "Raw Water Pump", range: "1.5–3.0 kg/cm²", tip: "Check suction air leaks, heat & live Amp on LCD." },
  { code: "4. PSF", name: "Pressure Sand Filter", range: "Backwash Daily", tip: "Always stop RWP before turning Manual blue MPV lever." },
  { code: "5. ACF", name: "Activated Carbon Filter", range: "Chlorine < 0.1 ppm", tip: "Removes chlorine that permanently burns RO membranes." },
  { code: "6. DP/DT", name: "Antiscalant Dosing + NRV", range: "Red LED Blinking", tip: "Never run DT dry; soak clogged NRV in warm water." },
  { code: "7. MF", name: "20\" 5-Micron Filter", range: "Change 15–30 Days", tip: "Press red air button after change; causes 80% of LPS trips." },
  { code: "8. LPS", name: "Low Pressure Switch", range: "Cut-off < 0.5–1 Bar", tip: "Mandatory ON in Pwd 234; never bypass." },
  { code: "9. HPP", name: "High Pressure Pump", range: "8–12 kg/cm²", tip: "Check 3-Ph fan arrow rotation & mechanical seal leaks." },
  { code: "10. HPS", name: "High Pressure Switch", range: "Trip > 15–16 Bar", tip: "Protects FRP vessels & membranes from over-pressure." },
  { code: "11. RO", name: "RO Membrane Vessel", range: "Delta P < 1.5–2 Bar", tip: "Schedule Alkaline → Acidic CIP if flow drops 10–15%." },
  { code: "12. TWT / Drain", name: "Pure TWT & Reject Drain", range: "Pure TDS 50–120 ppm", tip: "Never close SS Reject Valve fully while HPP runs.", isReject: true },
];

export function RoFlowDiagram() {
  const { colors } = useAppTheme();
  const [selected, setSelected] = useState<FlowStage | null>(null);
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!active || reduced) return;
      Animated.loop(Animated.timing(pulse, { toValue: 1, duration: 1400, useNativeDriver: true })).start();
    });
    return () => { active = false; };
  }, [pulse]);

  const dropletX = pulse.interpolate({ inputRange: [0, 1], outputRange: [0, 14] });
  return (
    <View style={styles.wrap}>
      <Text style={[styles.hint, { color: colors.textMuted }]}>Tap any stage to view normal range & troubleshooting tip</Text>
      <View style={styles.grid}>
        {STAGES.map((stage, idx) => (
          <View key={stage.code} style={styles.nodeWrap}>
            <Pressable onPress={() => setSelected(stage)} style={({ pressed }) => [styles.nodeCard, { backgroundColor: colors.surfaceMuted, borderColor: stage.isReject ? "#F59E0B" : "#38BDF8", transform: [{ translateY: pressed ? -2 : 0 }] }]}>
              <Text style={[styles.code, { color: stage.isReject ? "#F59E0B" : "#38BDF8" }]}>{stage.code}</Text>
              <Text style={[styles.name, { color: colors.text }]} numberOfLines={2}>{stage.name}</Text>
            </Pressable>
            {idx < STAGES.length - 1 ? (
              <View style={styles.pipeTrack}>
                <Animated.View style={[styles.waterDrop, { backgroundColor: stage.isReject ? "#F59E0B" : "#38BDF8", transform: [{ translateX: dropletX }] }]} />
              </View>
            ) : null}
          </View>
        ))}
      </View>
      <Modal visible={Boolean(selected)} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <Pressable style={styles.sheetBackdrop} onPress={() => setSelected(null)}>
          <View style={[styles.sheet, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { color: colors.primary }]}>{selected?.code} — {selected?.name}</Text>
              <Pressable onPress={() => setSelected(null)}><Ionicons name="close" size={22} color={colors.textMuted} /></Pressable>
            </View>
            <Text style={[styles.sheetLabel, { color: colors.textMuted }]}>NORMAL OPERATING RANGE</Text>
            <Text style={[styles.sheetVal, { color: colors.text }]}>{selected?.range}</Text>
            <Text style={[styles.sheetLabel, { color: colors.textMuted, marginTop: 12 }]}>QUICK TROUBLESHOOTING TIP</Text>
            <Text style={[styles.sheetVal, { color: colors.text }]}>{selected?.tip}</Text>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginVertical: 6 },
  hint: { fontSize: 11.5, fontWeight: "700", marginBottom: 10 },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 10 },
  nodeWrap: { width: "33.3%", flexDirection: "row", alignItems: "center" },
  nodeCard: { flex: 1, minHeight: 62, borderRadius: 12, borderWidth: 1.2, padding: 8, justifyContent: "center" },
  code: { fontSize: 10.5, fontWeight: "900" },
  name: { fontSize: 11, fontWeight: "700", marginTop: 2, lineHeight: 14 },
  pipeTrack: { width: 18, height: 3, backgroundColor: "rgba(56, 189, 248, 0.25)", overflow: "hidden", justifyContent: "center" },
  waterDrop: { width: 6, height: 3, borderRadius: 2 },
  sheetBackdrop: { flex: 1, backgroundColor: "rgba(9, 27, 58, 0.6)", justifyContent: "flex-end" },
  sheet: { borderTopLeftRadius: 22, borderTopRightRadius: 22, borderWidth: 1, padding: 20, paddingBottom: 32 },
  sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 14 },
  sheetTitle: { fontSize: 16, fontWeight: "800", flex: 1 },
  sheetLabel: { fontSize: 11, fontWeight: "800", letterSpacing: 0.5 },
  sheetVal: { fontSize: 14.5, fontWeight: "600", marginTop: 4, lineHeight: 21 },
});
