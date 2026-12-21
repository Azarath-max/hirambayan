import { useEffect, useMemo, useRef } from "react";
import { Animated, View, useWindowDimensions } from "react-native";

type Kind = "cook" | "carpenter" | "teacher" | "farmer" | "driver" | "police" | "doctor" | "child";
type Move = "bob" | "x" | "y";

function P({ x, y, w = 1, h = 1, c, s }: { x: number; y: number; w?: number; h?: number; c: string; s: number }) {
  return <View style={{ position: "absolute", left: x * s, top: y * s, width: w * s, height: h * s, backgroundColor: c }} />;
}

function Sprite({ kind, step, s }: { kind: Kind; step: 0 | 1; s: number }) {
  const skin = "#E7C89A";
  const outline = "#6B4F3A";
  const legA = step === 0 ? 2 : 3;
  const legB = step === 0 ? 6 : 5;
  const armUp = step === 0 ? 0 : 1;
  const isChild = kind === "child";
  const yOff = isChild ? 2 : 0;
  const bodyH = isChild ? 3 : 4;
  const legH = isChild ? 2 : 3;

  const Head = (
    <>
      <P x={3} y={1 + yOff} w={4} h={1} c={outline} s={s} />
      <P x={2} y={2 + yOff} w={6} h={4} c={skin} s={s} />
      <P x={3} y={2 + yOff} w={4} h={1} c="#3A2A1A" s={s} />
      <P x={3} y={4 + yOff} w={1} h={1} c="#2D241C" s={s} />
      <P x={6} y={4 + yOff} w={1} h={1} c="#2D241C" s={s} />
      <P x={4} y={5 + yOff} w={2} h={1} c="#C98B7A" s={s} />
    </>
  );

  const Legs = (
    <>
      <P x={legA} y={10 + yOff + (isChild ? -1 : 0)} w={2} h={legH} c={isChild ? "#4A6FA5" : "#5B4636"} s={s} />
      <P x={legB} y={10 + yOff + (isChild ? -1 : 0)} w={2} h={legH} c={isChild ? "#4A6FA5" : "#5B4636"} s={s} />
      <P x={legA} y={10 + yOff + legH + (isChild ? -1 : 0)} w={2} h={1} c="#3A2A1A" s={s} />
      <P x={legB} y={10 + yOff + legH + (isChild ? -1 : 0)} w={2} h={1} c="#3A2A1A" s={s} />
    </>
  );

  const Arms = ({ shirt }: { shirt: string }) => (
    <>
      <P x={2} y={6 + yOff} w={6} h={bodyH} c={shirt} s={s} />
      <P x={1} y={6 + yOff + armUp} w={1} h={3} c={skin} s={s} />
      <P x={8} y={6 + yOff + (armUp ? 0 : 1)} w={1} h={3} c={skin} s={s} />
      {Legs}
    </>
  );

  if (kind === "cook") return (
    <View style={{ width: 12 * s, height: 16 * s }}>
      {Head}
      <P x={3} y={0 + yOff} w={4} h={1} c="#FFFFFF" s={s} />
      <P x={4} y={-1 + yOff} w={2} h={1} c="#FFFFFF" s={s} />
      <Arms shirt="#FFFFFF" />
      <P x={3} y={8 + yOff} w={4} h={2} c="#E7E7E7" s={s} />
      <P x={9} y={7 + yOff} w={2} h={1} c="#9CA3AF" s={s} />
      <P x={9} y={8 + yOff} w={2} h={2} c="#D1D5DB" s={s} />
    </View>
  );
  if (kind === "carpenter") return (
    <View style={{ width: 12 * s, height: 16 * s }}>
      {Head}
      <P x={2} y={0 + yOff} w={6} h={1} c="#FFC83D" s={s} />
      <Arms shirt="#C46A2B" />
      <P x={9} y={5 + yOff} w={1} h={7} c="#A97C45" s={s} />
      <P x={9} y={4 + yOff} w={2} h={2} c="#9A9A9A" s={s} />
    </View>
  );
  if (kind === "teacher") return (
    <View style={{ width: 12 * s, height: 16 * s }}>
      {Head}
      <P x={2} y={4 + yOff} w={2} h={1} c="#6B4F3A" s={s} />
      <P x={6} y={4 + yOff} w={2} h={1} c="#6B4F3A" s={s} />
      <Arms shirt="#2DD4BF" />
      <P x={9} y={6 + yOff} w={2} h={3} c="#D94A4A" s={s} />
      <P x={10} y={5 + yOff} w={1} h={1} c="#D94A4A" s={s} />
    </View>
  );
  if (kind === "farmer") return (
    <View style={{ width: 12 * s, height: 16 * s }}>
      {Head}
      <P x={1} y={0 + yOff} w={8} h={1} c="#FFC83D" s={s} />
      <P x={2} y={1 + yOff} w={1} h={1} c="#FFC83D" s={s} />
      <P x={7} y={1 + yOff} w={1} h={1} c="#FFC83D" s={s} />
      <Arms shirt="#22B573" />
      <P x={9} y={7 + yOff} w={1} h={6} c="#8A5A3A" s={s} />
      <P x={9} y={6 + yOff} w={2} h={1} c="#8A5A3A" s={s} />
    </View>
  );
  if (kind === "driver") return (
    <View style={{ width: 12 * s, height: 16 * s }}>
      {Head}
      <P x={2} y={1 + yOff} w={6} h={1} c="#1D4ED8" s={s} />
      <P x={3} y={0 + yOff} w={4} h={1} c="#1D4ED8" s={s} />
      <Arms shirt="#3B82F6" />
      <P x={8} y={8 + yOff} w={3} h={2} c="#444444" s={s} />
      <P x={9} y={7 + yOff} w={1} h={1} c="#444444" s={s} />
    </View>
  );
  if (kind === "police") return (
    <View style={{ width: 12 * s, height: 16 * s }}>
      {Head}
      <P x={2} y={1 + yOff} w={6} h={1} c="#1E3A8A" s={s} />
      <P x={3} y={0 + yOff} w={4} h={1} c="#1E3A8A" s={s} />
      <P x={4} y={1 + yOff} w={2} h={1} c="#F2C94C" s={s} />
      <Arms shirt="#2563EB" />
      <P x={4} y={7 + yOff} w={2} h={1} c="#F2C94C" s={s} />
    </View>
  );
  if (kind === "doctor") return (
    <View style={{ width: 12 * s, height: 16 * s }}>
      {Head}
      <Arms shirt="#F8FAFC" />
      <P x={4} y={7 + yOff} w={1} h={2} c="#D94A4A" s={s} />
      <P x={3} y={8 + yOff} w={3} h={1} c="#D94A4A" s={s} />
      <P x={9} y={7 + yOff} w={1} h={3} c="#7A8A99" s={s} />
      <P x={9} y={10 + yOff} w={2} h={1} c="#7A8A99" s={s} />
    </View>
  );
  // child
  return (
    <View style={{ width: 12 * s, height: 16 * s }}>
      {Head}
      <P x={2} y={6 + yOff} w={6} h={bodyH} c="#FF6FAE" s={s} />
      <P x={1} y={6 + yOff + armUp} w={1} h={2} c={skin} s={s} />
      <P x={8} y={6 + yOff + (armUp ? 0 : 1)} w={1} h={2} c={skin} s={s} />
      {Legs}
      <P x={9} y={5 + yOff} w={1} h={1} c="#E7B24A" s={s} />
    </View>
  );
}

function AnimatedSprite({ kind, x, y, s = 3, delay = 0, flip = false, move = "bob", dist = 18, dur = 900 }: { kind: Kind; x: number; y: number; s?: number; delay?: number; flip?: boolean; move?: Move; dist?: number; dur?: number }) {
  const t = useRef(new Animated.Value(0)).current;
  const frame = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(t, { toValue: 1, duration: dur, useNativeDriver: true }),
      Animated.timing(t, { toValue: 0, duration: dur, useNativeDriver: true }),
    ]));
    const b = Animated.loop(Animated.sequence([
      Animated.delay(delay),
      Animated.timing(frame, { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.timing(frame, { toValue: 0, duration: 420, useNativeDriver: true }),
    ]));
    a.start(); b.start();
    return () => { a.stop(); b.stop(); };
  }, [t, frame, delay, dur]);
  const tx = move === "x" ? t.interpolate({ inputRange: [0, 1], outputRange: [0, dist] }) : 0;
  const ty = move === "y" ? t.interpolate({ inputRange: [0, 1], outputRange: [0, dist] }) : t.interpolate({ inputRange: [0, 1], outputRange: [0, -3] });
  const fa = frame.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [1, 1, 0, 0] });
  const fb = frame.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [0, 0, 1, 1] });
  return (
    <Animated.View style={{ position: "absolute", left: x, top: y, transform: [{ translateX: tx as any }, { translateY: ty as any }, { scaleX: flip ? -1 : 1 }] }}>
      <Animated.View style={{ opacity: fa }}><Sprite kind={kind} step={0} s={s} /></Animated.View>
      <Animated.View style={{ position: "absolute", left: 0, top: 0, opacity: fb }}><Sprite kind={kind} step={1} s={s} /></Animated.View>
    </Animated.View>
  );
}

type Item = { kind: Kind; x: number; y: number; s?: number; delay?: number; flip?: boolean; move?: Move; dist?: number; dur?: number };

export function BayanihanScene({ height = 72, opacity = 0.5, density = 8 }: { height?: number; opacity?: number; density?: number }) {
  const { width } = useWindowDimensions();
  const items = useMemo<Item[]>(() => {
    const kinds: Kind[] = ["cook", "carpenter", "teacher", "farmer", "driver", "police", "doctor", "child"];
    const moves: Move[] = ["x", "y", "bob", "x", "y", "bob", "x", "bob"];
    const count = Math.max(4, Math.min(density, 10));
    const maxX = Math.max(40, width - 50);
    const slots = Array.from({ length: count }).map((_, i) => i / count);
    // shuffle slots for random-but-spread placement (not on top of each other)
    for (let i = slots.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [slots[i], slots[j]] = [slots[j], slots[i]]; }
    return Array.from({ length: count }).map((_, i) => {
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      const move = moves[Math.floor(Math.random() * moves.length)];
      const slot = slots[i] ?? Math.random();
      return {
        kind,
        x: Math.round(slot * maxX + (Math.random() * 24 - 12)),
        y: Math.round(Math.random() * Math.max(0, height - 54)),
        s: kind === "child" ? 2 : 3,
        delay: Math.round(Math.random() * 700),
        flip: Math.random() > 0.5,
        move,
        dist: move === "bob" ? 3 : 10 + Math.round(Math.random() * 26),
        dur: 700 + Math.round(Math.random() * 900),
      };
    });
  // randomize once per mount/size bucket
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.round(width / 40), height, density]);

  return (
    <View style={{ width: "100%", height, overflow: "hidden", opacity }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {items.map((it, i) => <AnimatedSprite key={i} {...it} />)}
    </View>
  );
}

export function BayanihanCorners({ opacity = 0.35, height = 64 }: { opacity?: number; height?: number }) {
  return <BayanihanScene height={height} opacity={opacity} density={8} />;
}
