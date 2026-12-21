import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";

type Kind = "carry" | "farmer" | "vendor" | "walis" | "neighbor";

function P({ x, y, w = 1, h = 1, c, s }: { x: number; y: number; w?: number; h?: number; c: string; s: number }) {
  return <View style={{ position: "absolute", left: x * s, top: y * s, width: w * s, height: h * s, backgroundColor: c }} />;
}

function Sprite({ kind, step, s }: { kind: Kind; step: 0 | 1; s: number }) {
  const skin = "#E7C89A";
  const outline = "#6B4F3A";
  const legA = step === 0 ? 2 : 3;
  const legB = step === 0 ? 6 : 5;
  const armUp = step === 0 ? 0 : 1;

  const common = (
    <>
      {/* head */}
      <P x={3} y={1} w={4} h={1} c={outline} s={s} />
      <P x={2} y={2} w={6} h={4} c={skin} s={s} />
      <P x={3} y={2} w={4} h={1} c="#3A2A1A" s={s} />
      <P x={3} y={4} w={1} h={1} c="#2D241C" s={s} />
      <P x={6} y={4} w={1} h={1} c="#2D241C" s={s} />
      <P x={4} y={5} w={2} h={1} c="#C98B7A" s={s} />
    </>
  );

  if (kind === "farmer") {
    return (
      <View style={{ width: 12 * s, height: 16 * s }}>
        {common}
        <P x={1} y={0} w={8} h={1} c="#D9A84E" s={s} />
        <P x={2} y={1} w={1} h={1} c="#D9A84E" s={s} />
        <P x={7} y={1} w={1} h={1} c="#D9A84E" s={s} />
        <P x={2} y={6} w={6} h={4} c="#4FAE7A" s={s} />
        <P x={1} y={6 + armUp} w={1} h={3} c={skin} s={s} />
        <P x={8} y={6 + (armUp ? 0 : 1)} w={1} h={3} c={skin} s={s} />
        <P x={3} y={10} w={2} h={3} c="#6B4F3A" s={s} />
        <P x={5} y={10} w={2} h={3} c="#6B4F3A" s={s} />
        <P x={legA} y={13} w={2} h={1} c="#3A2A1A" s={s} />
        <P x={legB} y={13} w={2} h={1} c="#3A2A1A" s={s} />
        <P x={9} y={7} w={1} h={6} c="#8A5A3A" s={s} />
        <P x={9} y={6} w={2} h={1} c="#8A5A3A" s={s} />
      </View>
    );
  }

  if (kind === "vendor") {
    return (
      <View style={{ width: 12 * s, height: 16 * s }}>
        {common}
        <P x={2} y={6} w={6} h={4} c="#D97B4A" s={s} />
        <P x={1} y={6 + armUp} w={1} h={3} c={skin} s={s} />
        <P x={8} y={7 - armUp} w={1} h={2} c={skin} s={s} />
        <P x={3} y={10} w={2} h={3} c="#5B4636" s={s} />
        <P x={5} y={10} w={2} h={3} c="#5B4636" s={s} />
        <P x={legA} y={13} w={2} h={1} c="#3A2A1A" s={s} />
        <P x={legB} y={13} w={2} h={1} c="#3A2A1A" s={s} />
        {/* bayong/basket */}
        <P x={8} y={9 - armUp} w={3} h={2} c="#C89B5A" s={s} />
        <P x={9} y={8 - armUp} w={1} h={1} c="#A97C45" s={s} />
      </View>
    );
  }

  if (kind === "walis") {
    return (
      <View style={{ width: 12 * s, height: 16 * s }}>
        {common}
        <P x={2} y={6} w={6} h={4} c="#5B8FD9" s={s} />
        <P x={1} y={6 + armUp} w={1} h={3} c={skin} s={s} />
        <P x={8} y={6 + (armUp ? 0 : 1)} w={1} h={3} c={skin} s={s} />
        <P x={3} y={10} w={2} h={3} c="#5B4636" s={s} />
        <P x={5} y={10} w={2} h={3} c="#5B4636" s={s} />
        <P x={legA} y={13} w={2} h={1} c="#3A2A1A" s={s} />
        <P x={legB} y={13} w={2} h={1} c="#3A2A1A" s={s} />
        {/* walis tingting */}
        <P x={9} y={5} w={1} h={8} c="#A97C45" s={s} />
        <P x={8} y={12} w={3} h={2} c="#D9C27A" s={s} />
      </View>
    );
  }

  if (kind === "carry") {
    return (
      <View style={{ width: 14 * s, height: 16 * s }}>
        {common}
        <P x={2} y={6} w={6} h={4} c="#E7B24A" s={s} />
        <P x={1} y={5 + armUp} w={1} h={3} c={skin} s={s} />
        <P x={8} y={5 + armUp} w={1} h={3} c={skin} s={s} />
        <P x={3} y={10} w={2} h={3} c="#6B4F3A" s={s} />
        <P x={5} y={10} w={2} h={3} c="#6B4F3A" s={s} />
        <P x={legA} y={13} w={2} h={1} c="#3A2A1A" s={s} />
        <P x={legB} y={13} w={2} h={1} c="#3A2A1A" s={s} />
        {/* box carried (bayanihan) */}
        <P x={9} y={4 + armUp} w={4} h={3} c="#C89B5A" s={s} />
        <P x={10} y={5 + armUp} w={2} h={1} c="#A97C45" s={s} />
      </View>
    );
  }

  // neighbor / helper waving
  return (
    <View style={{ width: 12 * s, height: 16 * s }}>
      {common}
      <P x={2} y={6} w={6} h={4} c="#8FBF6A" s={s} />
      <P x={1} y={6 + armUp} w={1} h={3} c={skin} s={s} />
      <P x={8} y={4 + (armUp ? 1 : 0)} w={1} h={3} c={skin} s={s} />
      <P x={3} y={10} w={2} h={3} c="#5B4636" s={s} />
      <P x={5} y={10} w={2} h={3} c="#5B4636" s={s} />
      <P x={legA} y={13} w={2} h={1} c="#3A2A1A" s={s} />
      <P x={legB} y={13} w={2} h={1} c="#3A2A1A" s={s} />
    </View>
  );
}

function AnimatedSprite({ kind, x, y, s = 3, delay = 0, flip = false }: { kind: Kind; x: number; y: number; s?: number; delay?: number; flip?: boolean }) {
  const bob = useRef(new Animated.Value(0)).current;
  const frame = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(bob, { toValue: 1, duration: 480, useNativeDriver: true }),
      Animated.timing(bob, { toValue: 0, duration: 480, useNativeDriver: true }),
    ]));
    const b = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(frame, { toValue: 1, duration: 480, useNativeDriver: true }),
      Animated.timing(frame, { toValue: 0, duration: 480, useNativeDriver: true }),
    ]));
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [bob, frame, delay]);
  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -2] });
  const fa = frame.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [1, 1, 0, 0] });
  const fb = frame.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [0, 0, 1, 1] });
  return (
    <Animated.View style={{ position: "absolute", left: x, bottom: y, transform: [{ translateY }, { scaleX: flip ? -1 : 1 }] }}>
      <Animated.View style={{ opacity: fa }}><Sprite kind={kind} step={0} s={s} /></Animated.View>
      <Animated.View style={{ position: "absolute", left: 0, top: 0, opacity: fb }}><Sprite kind={kind} step={1} s={s} /></Animated.View>
    </Animated.View>
  );
}

export function BayanihanScene({ height = 60, opacity = 0.55 }: { height?: number; opacity?: number }) {
  return (
    <View style={{ width: "100%", height, overflow: "hidden", opacity }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <AnimatedSprite kind="farmer" x={10} y={0} s={3} delay={0} />
      <AnimatedSprite kind="carry" x={90} y={0} s={3} delay={140} />
      <AnimatedSprite kind="vendor" x={180} y={0} s={3} delay={260} flip />
      <AnimatedSprite kind="walis" x={260} y={0} s={3} delay={80} />
      <AnimatedSprite kind="neighbor" x={340} y={0} s={3} delay={320} flip />
    </View>
  );
}

export function BayanihanCorners({ opacity = 0.35, height = 56 }: { opacity?: number; height?: number }) {
  return (
    <View style={{ width: "100%", height, overflow: "hidden", opacity }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <AnimatedSprite kind="vendor" x={8} y={0} s={3} delay={0} />
      <AnimatedSprite kind="neighbor" x={80} y={0} s={3} delay={200} flip />
      <AnimatedSprite kind="carry" x={220} y={0} s={3} delay={100} />
      <AnimatedSprite kind="farmer" x={300} y={0} s={3} delay={300} flip />
    </View>
  );
}
