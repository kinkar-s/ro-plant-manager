import { BRAND_ASSETS, BRAND_INFO } from "@/constants/branding";
import { Image } from "expo-image";
import { useEffect, useState } from "react";
import {
    AccessibilityInfo,
    Animated,
    Easing,
    StyleSheet,
    Text,
    View,
} from "react-native";

const MOTES = [
  { x: -52, delay: 120, size: 5 },
  { x: -34, delay: 260, size: 7 },
  { x: -18, delay: 80, size: 4 },
  { x: -6, delay: 320, size: 6 },
  { x: 10, delay: 160, size: 5 },
  { x: 24, delay: 40, size: 7 },
  { x: 40, delay: 280, size: 4 },
  { x: 56, delay: 200, size: 6 },
  { x: -42, delay: 400, size: 5 },
  { x: 32, delay: 380, size: 5 },
];

export function SevaSplashOverlay({ onFinish }: { onFinish: () => void }) {
  const [visible, setVisible] = useState(true);

  const [containerOpacity] = useState(() => new Animated.Value(1));
  const [containerY] = useState(() => new Animated.Value(0));
  const [sparkScale] = useState(() => new Animated.Value(0.2));
  const [sparkOpacity] = useState(() => new Animated.Value(0));
  const [ripple1] = useState(() => new Animated.Value(0));
  const [ripple2] = useState(() => new Animated.Value(0));
  const [emblemScale] = useState(() => new Animated.Value(0.85));
  const [emblemOpacity] = useState(() => new Animated.Value(0));
  const [textY] = useState(() => new Animated.Value(16));
  const [textOpacity] = useState(() => new Animated.Value(0));
  const [progressAnim] = useState(() => new Animated.Value(0));
  const [moteAnims] = useState(() => MOTES.map(() => new Animated.Value(0)));

  useEffect(() => {
    let active = true;

    const start = async () => {
      const reduced = await AccessibilityInfo.isReduceMotionEnabled();
      if (reduced) {
        setTimeout(() => {
          if (!active) return;
          setVisible(false);
          onFinish();
        }, 650);
        return;
      }

      // 1. Golden Diya Spark Ignition + Upward Floating Motes
      Animated.parallel([
        Animated.sequence([
          Animated.timing(sparkOpacity, {
            toValue: 0.95,
            duration: 380,
            useNativeDriver: true,
          }),
          Animated.timing(sparkOpacity, {
            toValue: 0.25,
            duration: 700,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(sparkScale, {
          toValue: 1.5,
          duration: 750,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        ...moteAnims.map((anim, i) =>
          Animated.sequence([
            Animated.delay(MOTES[i].delay),
            Animated.timing(anim, {
              toValue: 1,
              duration: 1300,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }),
          ]),
        ),
      ]).start();

      // 2. Water Ripples + Emblem Reveal at 0.5s
      Animated.sequence([
        Animated.delay(500),
        Animated.parallel([
          Animated.timing(ripple1, {
            toValue: 1,
            duration: 1050,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.delay(220),
            Animated.timing(ripple2, {
              toValue: 1,
              duration: 1050,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(emblemOpacity, {
            toValue: 1,
            duration: 500,
            useNativeDriver: true,
          }),
          Animated.spring(emblemScale, {
            toValue: 1,
            friction: 7,
            tension: 50,
            useNativeDriver: true,
          }),
        ]),
      ]).start();

      // 3. Title & Progress Bar
      Animated.sequence([
        Animated.delay(800),
        Animated.parallel([
          Animated.timing(textOpacity, {
            toValue: 1,
            duration: 480,
            useNativeDriver: true,
          }),
          Animated.timing(textY, {
            toValue: 0,
            duration: 480,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(progressAnim, {
            toValue: 1,
            duration: 1450,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: false,
          }),
        ]),
      ]).start();

      // 4. Smooth Upward Exit at 2.4s
      setTimeout(() => {
        if (!active) return;
        Animated.parallel([
          Animated.timing(containerOpacity, {
            toValue: 0,
            duration: 420,
            useNativeDriver: true,
          }),
          Animated.timing(containerY, {
            toValue: -28,
            duration: 420,
            easing: Easing.in(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start(() => {
          if (!active) return;
          setVisible(false);
          onFinish();
        });
      }, 2400);
    };

    void start();
    return () => {
      active = false;
    };
  }, [
    containerOpacity,
    containerY,
    emblemOpacity,
    emblemScale,
    moteAnims,
    onFinish,
    progressAnim,
    ripple1,
    ripple2,
    sparkOpacity,
    sparkScale,
    textOpacity,
    textY,
  ]);

  if (!visible) return null;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["8%", "100%"],
  });

  return (
    <Animated.View
      style={[
        styles.overlay,
        {
          opacity: containerOpacity,
          transform: [{ translateY: containerY }],
        },
      ]}
    >
      <View style={styles.centerStage}>
        {/* Golden Diya Radial Spark */}
        <Animated.View
          style={[
            styles.sparkGlow,
            {
              opacity: sparkOpacity,
              transform: [{ scale: sparkScale }],
            },
          ]}
        />

        {/* Upward-Drifting Golden Motes */}
        {MOTES.map((m, idx) => {
          const translateY = moteAnims[idx].interpolate({
            inputRange: [0, 1],
            outputRange: [12, -105],
          });
          const opacity = moteAnims[idx].interpolate({
            inputRange: [0, 0.25, 0.8, 1],
            outputRange: [0, 0.95, 0.6, 0],
          });
          return (
            <Animated.View
              key={`mote_${idx}`}
              style={[
                styles.mote,
                {
                  width: m.size,
                  height: m.size,
                  borderRadius: m.size / 2,
                  left: "50%",
                  marginLeft: m.x,
                  opacity,
                  transform: [{ translateY }],
                },
              ]}
            />
          );
        })}

        {/* Two Concentric Cyan Water Ripples */}
        {[ripple1, ripple2].map((rip, idx) => {
          const scale = rip.interpolate({
            inputRange: [0, 1],
            outputRange: [0.4, 2.3],
          });
          const opacity = rip.interpolate({
            inputRange: [0, 0.2, 1],
            outputRange: [0, 0.7, 0],
          });
          return (
            <Animated.View
              key={`rip_${idx}`}
              style={[styles.rippleRing, { opacity, transform: [{ scale }] }]}
            />
          );
        })}

        {/* Transparent Emblem Reveal */}
        <Animated.View
          style={{
            opacity: emblemOpacity,
            transform: [{ scale: emblemScale }],
          }}
        >
          <Image
            source={BRAND_ASSETS.emblem}
            style={styles.emblem}
            contentFit="contain"
          />
        </Animated.View>
      </View>

      {/* Foundation Typography + Liquid Cyan Progress Bar */}
      <Animated.View
        style={[
          styles.textBlock,
          { opacity: textOpacity, transform: [{ translateY: textY }] },
        ]}
      >
        <Text style={styles.goldTitle}>
          {BRAND_INFO.foundationName.toUpperCase()}
        </Text>
        <Text style={styles.whiteSub}>{BRAND_INFO.shortSubtitle}</Text>

        <View style={styles.loaderTrack}>
          <Animated.View
            style={[styles.loaderFill, { width: progressWidth }]}
          />
        </View>

        <Text style={styles.portalFooter}>
          {BRAND_INFO.greeting} • {BRAND_INFO.websiteLabel}
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#091B3A",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 9999,
    paddingHorizontal: 24,
  },
  centerStage: {
    width: 220,
    height: 220,
    alignItems: "center",
    justifyContent: "center",
  },
  sparkGlow: {
    position: "absolute",
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: "#F59E0B",
    shadowColor: "#FDE68A",
    shadowOpacity: 0.9,
    shadowRadius: 36,
    elevation: 14,
  },
  mote: {
    position: "absolute",
    backgroundColor: "#FDE68A",
  },
  rippleRing: {
    position: "absolute",
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 2,
    borderColor: "rgba(56, 189, 248, 0.65)",
  },
  emblem: {
    width: 158,
    height: 158,
  },
  textBlock: {
    alignItems: "center",
    marginTop: 22,
    width: "100%",
  },
  goldTitle: {
    color: "#FDE68A",
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1.5,
    textAlign: "center",
  },
  whiteSub: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "700",
    letterSpacing: 1.8,
    marginTop: 6,
  },
  loaderTrack: {
    width: 190,
    height: 6,
    borderRadius: 99,
    backgroundColor: "rgba(56, 189, 248, 0.2)",
    overflow: "hidden",
    marginTop: 22,
  },
  loaderFill: {
    height: "100%",
    borderRadius: 99,
    backgroundColor: "#38BDF8",
  },
  portalFooter: {
    color: "rgba(255, 255, 255, 0.55)",
    fontSize: 11.5,
    marginTop: 18,
    fontWeight: "600",
  },
});
