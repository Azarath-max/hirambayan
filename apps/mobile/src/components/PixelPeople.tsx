import { useEffect, useRef } from "react";
import { Animated, Text, View } from "react-native";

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
      <P x={9} y={6 + yOff} w={2} h={3} c="#EF4444" s={s} />
      <P x={10} y={5 + yOff} w={1} h={1} c="#EF4444" s={s} />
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
      <P x={4} y={7 + yOff} w={1} h={2} c="#EF4444" s={s} />
      <P x={3} y={8 + yOff} w={3} h={1} c="#EF4444" s={s} />
      <P x={9} y={7 + yOff} w={1} h={3} c="#7A8A99" s={s} />
      <P x={9} y={10 + yOff} w={2} h={1} c="#7A8A99" s={s} />
    </View>
  );
  return (
    <View style={{ width: 12 * s, height: 16 * s }}>
      {Head}
      <P x={2} y={6 + yOff} w={6} h={bodyH} c="#FF6FAE" s={s} />
      <P x={1} y={6 + yOff + armUp} w={1} h={2} c={skin} s={s} />
      <P x={8} y={6 + yOff + (armUp ? 0 : 1)} w={1} h={2} c={skin} s={s} />
      {Legs}
      <P x={9} y={5 + yOff} w={1} h={1} c="#FFC83D" s={s} />
    </View>
  );
}

export function BayanihanLine() {
  const kinds: Kind[] = ["cook", "carpenter", "teacher", "farmer", "driver", "police", "doctor", "child"];
  const size = 2;
  const gap = 34;
  const rowWidth = kinds.length * gap;
  const itemX = useRef(new Animated.Value(0)).current;
  const frame = useRef(new Animated.Value(0)).current;
  const heartL = useRef(new Animated.Value(0)).current;
  const heartR = useRef(new Animated.Value(0)).current;
  const dir = useRef(1);

  useEffect(() => {
    const walk = Animated.loop(Animated.sequence([
      Animated.timing(frame, { toValue: 1, duration: 350, useNativeDriver: true }),
      Animated.timing(frame, { toValue: 0, duration: 350, useNativeDriver: true }),
    ]));
    walk.start();

    const pass = () => {
      const toRight = dir.current === 1;
      itemX.setValue(toRight ? 0 : 1);
      Animated.timing(itemX, { toValue: toRight ? 1 : 0, duration: 3200, useNativeDriver: true }).start(({ finished }) => {
        if (!finished) return;
        const heart = toRight ? heartR : heartL;
        heart.setValue(0);
        Animated.sequence([
          Animated.timing(heart, { toValue: 1, duration: 220, useNativeDriver: true }),
          Animated.delay(500),
          Animated.timing(heart, { toValue: 0, duration: 220, useNativeDriver: true }),
        ]).start(() => {
          dir.current = toRight ? -1 : 1;
          pass();
        });
      });
    };
    pass();
    return () => { walk.stop(); itemX.stopAnimation(); heartL.stopAnimation(); heartR.stopAnimation(); };
  }, [itemX, frame, heartL, heartR]);

  const translateX = itemX.interpolate({ inputRange: [0, 1], outputRange: [0, rowWidth - 24] });
  const fa = frame.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [1, 1, 0, 0] });
  const fb = frame.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [0, 0, 1, 1] });
  const heartStyle = (v: Animated.Value) => ({ opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.2] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) }] });

  return (
    <View style={{ marginTop: 14, paddingTop: 10, borderTopWidth: 1, borderTopColor: "rgba(255,249,239,0.18)" }}>
      <Text style={{ color: "#FBE7B2", fontSize: 11, fontWeight: "700", textAlign: "center", marginBottom: 4 }}>Bayanihan sa komunidad</Text>
      <View style={{ height: 54, width: "100%", maxWidth: rowWidth, alignSelf: "center", position: "relative", overflow: "hidden" }}>
        {kinds.map((kind, i) => (
          <View key={kind} style={{ position: "absolute", left: i * gap, bottom: 0 }}>
            <Animated.View style={{ opacity: fa }}><Sprite kind={kind} step={0} s={size} /></Animated.View>
            <Animated.View style={{ position: "absolute", left: 0, top: 0, opacity: fb }}><Sprite kind={kind} step={1} s={size} /></Animated.View>
          </View>
        ))}
        <Animated.View style={{ position: "absolute", bottom: 14, left: 8, transform: [{ translateX }] }}>
          <View style={{ width: 10, height: 8, backgroundColor: "#FFC83D", borderRadius: 1, borderWidth: 1, borderColor: "#C46A2B" }} />
        </Animated.View>
        <Animated.View style={[{ position: "absolute", left: 2, top: -2 }, heartStyle(heartL)]}>
          <Heart />
        </Animated.View>
        <Animated.View style={[{ position: "absolute", right: 2, top: -2 }, heartStyle(heartR)]}>
          <Heart />
        </Animated.View>
      </View>
    </View>
  );
}

function Heart() {
  return (
    <View style={{ width: 14, height: 12 }}>
      <View style={{ position: "absolute", left: 1, top: 2, width: 5, height: 5, backgroundColor: "#FF5A8A", borderRadius: 2 }} />
      <View style={{ position: "absolute", left: 6, top: 2, width: 5, height: 5, backgroundColor: "#FF5A8A", borderRadius: 2 }} />
      <View style={{ position: "absolute", left: 3, top: 5, width: 6, height: 5, backgroundColor: "#FF5A8A", transform: [{ rotate: "45deg" }] }} />
    </View>
  );
}
