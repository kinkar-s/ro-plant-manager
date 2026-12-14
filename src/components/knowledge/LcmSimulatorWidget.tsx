import { useEffect, useState } from "react";
import { AccessibilityInfo, Animated, Platform, Pressable, StyleSheet, Text, View } from "react-native";

type LedKey = "RWT" | "RWP" | "LPS" | "HPP" | "HPS" | "FSV" | "TWT";
const LED_ORDER: LedKey[] = ["RWT", "RWP", "LPS", "HPP", "HPS", "FSV", "TWT"];
const FAULT_LEDS: LedKey[] = ["RWT", "LPS", "HPS"];
const LCD_FRAMES = [
  ["RWP: 0002.15 Amp", "HPP: 0003.48 Amp"],
  ["VOLT: 232 V (OK)", "TDS : 082 ppm   "],
  ["MODE: AUTO SAFE ", "PRESS: 10.2 Bar "],
];

export function LcmSimulatorWidget() {
  const [mode, setMode] = useState<"AUTO" | "MANUAL">("AUTO");
  const [rwpOn, setRwpOn] = useState(true);
  const [hppOn, setHppOn] = useState(true);
  const [fsvOn, setFsvOn] = useState(false);
  const [faultLed, setFaultLed] = useState<LedKey | null>(null);
  const [frameIdx, setFrameIdx] = useState(0);
  const [breathe] = useState(() => new Animated.Value(0.65));
  const [blink] = useState(() => new Animated.Value(1));
  const [lcdSlide] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (!active || reduced) return;
      Animated.loop(Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0.5, duration: 1000, useNativeDriver: true }),
      ])).start();
      Animated.loop(Animated.sequence([
        Animated.timing(blink, { toValue: 0.15, duration: 380, useNativeDriver: true }),
        Animated.timing(blink, { toValue: 1, duration: 380, useNativeDriver: true }),
      ])).start();
    });
    const timer = setInterval(() => {
      lcdSlide.setValue(8);
      setFrameIdx((prev) => (prev + 1) % LCD_FRAMES.length);
      Animated.timing(lcdSlide, { toValue: 0, duration: 280, useNativeDriver: true }).start();
    }, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [breathe, blink, lcdSlide]);

  const isLedActive = (led: LedKey) => {
    if (faultLed === led) return true;
    if (led === "RWP") return rwpOn && !faultLed;
    if (led === "HPP") return hppOn && !faultLed;
    if (led === "FSV") return fsvOn && !faultLed;
    return false;
  };
  const lcdLines = faultLed
    ? [`ALARM: ${faultLed} TRIP!`, "CHECK & RESET   "]
    : mode === "MANUAL"
      ? [`MANUAL  RWP:${rwpOn ? "ON " : "OFF"}`, `        HPP:${hppOn ? "ON " : "OFF"}`]
      : LCD_FRAMES[frameIdx];

  return (
    <View style={styles.panelBox}>
      <View style={styles.topRow}>
        <Text style={styles.brandBadge}>LCM INTELLIGENT RO CONTROLLER</Text>
        <Pressable onPress={() => { setFaultLed(null); setMode((m) => (m === "AUTO" ? "MANUAL" : "AUTO")); }} style={[styles.modePill, { backgroundColor: mode === "AUTO" ? "#10B981" : "#F59E0B" }]}>
          <Text style={styles.modePillText}>{mode}</Text>
        </Pressable>
      </View>
      <View style={styles.lcdBezel}>
        <Animated.View style={{ transform: [{ translateY: lcdSlide }] }}>
          <Text style={styles.lcdLine}>{lcdLines[0]}</Text>
          <Text style={styles.lcdLine}>{lcdLines[1]}</Text>
        </Animated.View>
      </View>
      <View style={styles.ledRow}>
        {LED_ORDER.map((led) => {
          const active = isLedActive(led);
          const isFault = FAULT_LEDS.includes(led);
          const color = !active ? "#334155" : isFault ? "#EF4444" : led === "FSV" ? "#38BDF8" : "#10B981";
          const animOpacity = !active ? 1 : isFault ? blink : breathe;
          return (
            <Pressable key={led} onPress={() => {
              if (isFault) setFaultLed((cur) => (cur === led ? null : led));
              else if (led === "FSV") setFsvOn((v) => !v);
            }} style={styles.ledItem}>
              <Animated.View style={[styles.ledDot, { backgroundColor: color, opacity: animOpacity, shadowColor: active ? color : "transparent" }]} />
              <Text style={styles.ledLabel}>{led}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.btnRow}>
        <Pressable onPress={() => { setFaultLed(null); setMode((m) => (m === "AUTO" ? "MANUAL" : "AUTO")); }} style={({ pressed }) => [styles.ctrlBtn, pressed && { transform: [{ translateY: 2 }], opacity: 0.85 }]}>
          <Text style={styles.ctrlBtnTitle}>SET</Text><Text style={styles.ctrlBtnSub}>AUTO/MAN</Text>
        </Pressable>
        <Pressable onPress={() => { setFaultLed(null); setMode("MANUAL"); setRwpOn((v) => !v); }} style={({ pressed }) => [styles.ctrlBtn, pressed && { transform: [{ translateY: 2 }], opacity: 0.85 }]}>
          <Text style={styles.ctrlBtnTitle}>►</Text><Text style={styles.ctrlBtnSub}>RWP</Text>
        </Pressable>
        <Pressable onPress={() => { setFaultLed(null); setMode("MANUAL"); setHppOn((v) => !v); }} style={({ pressed }) => [styles.ctrlBtn, pressed && { transform: [{ translateY: 2 }], opacity: 0.85 }]}>
          <Text style={styles.ctrlBtnTitle}>▲</Text><Text style={styles.ctrlBtnSub}>HPP</Text>
        </Pressable>
      </View>
      <Text style={styles.simHint}>Tap SET / ► / ▲ to test pumps, or tap LPS / HPS / RWT LEDs to simulate an alarm</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  panelBox: { backgroundColor: "#0F2C59", borderRadius: 18, padding: 14, borderWidth: 1.5, borderColor: "rgba(56, 189, 248, 0.35)", marginBottom: 14 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 10 },
  brandBadge: { color: "#FDE68A", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 },
  modePill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 99 },
  modePillText: { color: "#091B3A", fontSize: 11, fontWeight: "900" },
  lcdBezel: { backgroundColor: "#072F5F", borderRadius: 10, borderWidth: 2, borderColor: "#1B6B93", paddingVertical: 12, paddingHorizontal: 14, overflow: "hidden", marginBottom: 14 },
  lcdLine: { color: "#7DD3FC", fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }), fontSize: 15, fontWeight: "700", letterSpacing: 1.1, lineHeight: 22, fontVariant: ["tabular-nums"] },
  ledRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 14, paddingHorizontal: 4 },
  ledItem: { alignItems: "center", gap: 5 },
  ledDot: { width: 15, height: 15, borderRadius: 8, borderWidth: 1.5, borderColor: "rgba(255,255,255,0.25)", shadowOpacity: 0.9, shadowRadius: 8, elevation: 4 },
  ledLabel: { color: "#CBD5E1", fontSize: 10, fontWeight: "800" },
  btnRow: { flexDirection: "row", gap: 10 },
  ctrlBtn: { flex: 1, backgroundColor: "#16386E", borderRadius: 12, borderWidth: 1, borderColor: "rgba(56, 189, 248, 0.4)", borderBottomWidth: 3, borderBottomColor: "#091B3A", paddingVertical: 10, alignItems: "center" },
  ctrlBtnTitle: { color: "#FFFFFF", fontSize: 15, fontWeight: "900" },
  ctrlBtnSub: { color: "#38BDF8", fontSize: 9.5, fontWeight: "800", marginTop: 2 },
  simHint: { color: "rgba(203, 213, 225, 0.7)", fontSize: 11, textAlign: "center", marginTop: 10 },
});
