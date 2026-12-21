import { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

type PersonProps = { x: number; y: number; shirt: string; hat?: string; pants?: string; skin?: string; size?: number; flip?: boolean; delay?: number };

function Pixel({ x, y, w, h, color, size }: { x: number; y: number; w: number; h: number; color: string; size: number }) {
  return <View style={{ position: "absolute", left: x * size, top: y * size, width: w * size, height: h * size, backgroundColor: color }} />;
}

function PersonFrame({ shirt, hat, pants = "#5B4636", skin = "#D8B48A", size = 2, step = 0 }: { shirt: string; hat?: string; pants?: string; skin?: string; size: number; step: number }) {
  // 2-frame walk: legs/arms shift slightly
  const legL = step === 0 ? 1 : 2;
  const legR = step === 0 ? 4 : 3;
  const armL = step === 0 ? 0 : 1;
  const armR = step === 0 ? 5 : 4;
  return (
    <View style={{ width: 6 * size, height: 9 * size }}>
      {hat ? <Pixel x={1} y={0} w={4} h={1} color={hat} size={size} /> : null}
      <Pixel x={2} y={hat ? 1 : 0} w={2} h={1} color={skin} size={size} />
      <Pixel x={1} y={hat ? 2 : 1} w={4} h={1} color={skin} size={size} />
      <Pixel x={1} y={hat ? 3 : 2} w={4} h={3} color={shirt} size={size} />
      <Pixel x={legL} y={hat ? 6 : 5} w={1} h={2} color={pants} size={size} />
      <Pixel x={legR} y={hat ? 6 : 5} w={1} h={2} color={pants} size={size} />
      <Pixel x={armL} y={hat ? 3 : 2} w={1} h={2} color={skin} size={size} />
      <Pixel x={armR} y={hat ? 3 : 2} w={1} h={2} color={skin} size={size} />
      {/* small carry item to suggest bayanihan/helping */}
      {step === 1 ? <Pixel x={6} y={hat ? 4 : 3} w={1} h={1} color="#C89B5A" size={size} /> : null}
    </View>
  );
}

function AnimatedPerson({ x, y, shirt, hat, pants, skin, size = 2, flip, delay = 0 }: PersonProps) {
  const bob = useRef(new Animated.Value(0)).current;
  const frame = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const bobAnim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(bob, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: 420, useNativeDriver: true }),
      ])
    );
    const frameAnim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(frame, { toValue: 1, duration: 420, useNativeDriver: true }),
        Animated.timing(frame, { toValue: 0, duration: 420, useNativeDriver: true }),
      ])
    );
    bobAnim.start();
    frameAnim.start();
    return () => { bobAnim.stop(); frameAnim.stop(); };
  }, [bob, frame, delay]);

  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -1.5 * size] });
  // crossfade-ish two frames by opacity swap
  const a = frame.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [1, 1, 0, 0] });
  const b = frame.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [0, 0, 1, 1] });

  return (
    <Animated.View style={{ position: "absolute", left: x, top: y, transform: [{ translateY }, { scaleX: flip ? -1 : 1 }] }}>
      <Animated.View style={{ opacity: a }}>
        <PersonFrame shirt={shirt} hat={hat} pants={pants} skin={skin} size={size} step={0} />
      </Animated.View>
      <Animated.View style={{ position: "absolute", top: 0, left: 0, opacity: b }}>
        <PersonFrame shirt={shirt} hat={hat} pants={pants} skin={skin} size={size} step={1} />
      </Animated.View>
    </Animated.View>
  );
}

export function BayanihanScene({ height = 44, opacity = 0.5 }: { height?: number; opacity?: number }) {
  // Small scattered Filipino everyday/bayanihan characters (farmer, vendor, builder, neighbor)
  return (
    <View style={[styles.scene, { height, opacity }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <AnimatedPerson x={8} y={10} size={2} shirt="#4FAE7A" hat="#E7B24A" delay={0} />
      <AnimatedPerson x={52} y={12} size={2} shirt="#D97B4A" delay={120} />
      <AnimatedPerson x={96} y={8} size={2} shirt="#5B8FD9" hat="#8A5A3A" delay={240} flip />
      <AnimatedPerson x={150} y={12} size={2} shirt="#E7B24A" delay={60} />
      <AnimatedPerson x={196} y={9} size={2} shirt="#8FBF6A" hat="#D97B4A" delay={300} flip />
      <AnimatedPerson x={248} y={12} size={2} shirt="#C96B6B" delay={180} />
      {/* tiny shared item (bayanihan) */}
      <View style={{ position: "absolute", left: 126, top: 24, width: 16, height: 8, backgroundColor: "#C89B5A", borderRadius: 1 }} />
    </View>
  );
}

export function BayanihanCorners({ opacity = 0.28 }: { opacity?: number }) {
  return (
    <View style={[styles.corners, { opacity }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <AnimatedPerson x={0} y={6} size={2} shirt="#4FAE7A" hat="#E7B24A" delay={0} />
      <AnimatedPerson x={40} y={10} size={2} shirt="#D97B4A" delay={180} flip />
      <AnimatedPerson x={210} y={8} size={2} shirt="#5B8FD9" delay={90} />
      <AnimatedPerson x={260} y={10} size={2} shirt="#F3D27A" hat="#1E5B3F" delay={260} flip />
    </View>
  );
}

const styles = StyleSheet.create({
  scene: { width: "100%", overflow: "hidden", position: "relative" },
  corners: { width: "100%", height: 40, overflow: "hidden", position: "relative" },
});
