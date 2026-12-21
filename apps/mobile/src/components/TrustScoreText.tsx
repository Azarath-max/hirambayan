import { useEffect, useRef } from "react";
import { Animated, Text, type TextStyle, type StyleProp } from "react-native";
import { trustLabel, trustTier } from "../lib/trust";

export function TrustScoreText({ score, style, showLabel = true }: { score: number; style?: StyleProp<TextStyle>; showLabel?: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const isGold = score >= 100;
  const isRisk = score <= 25;

  useEffect(() => {
    if (!isGold && !isRisk) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: isGold ? 700 : 600, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 0, duration: isGold ? 700 : 600, useNativeDriver: false }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [pulse, isGold, isRisk]);

  const tier = trustTier(score);
  const text = showLabel ? trustLabel(score) : String(score);
  const color = isGold
    ? pulse.interpolate({ inputRange: [0, 1], outputRange: ["#FFD76A", "#FFF8C2"] })
    : isRisk
      ? pulse.interpolate({ inputRange: [0, 1], outputRange: ["#FF4D4D", "#FFB0B0"] })
      : tier.color;

  const textShadowRadius = isGold || isRisk ? pulse.interpolate({ inputRange: [0, 1], outputRange: [2, 12] }) : 0;
  const textShadowColor = isGold ? "rgba(255, 215, 106, 0.95)" : isRisk ? "rgba(255, 60, 60, 0.9)" : "transparent";

  if (!isGold && !isRisk) {
    return <Text style={[{ fontWeight: "800" }, style, { color: tier.color }]}>{text}</Text>;
  }

  return (
    <Animated.Text style={[{ fontWeight: "900" }, style, { color: color as any, textShadowColor, textShadowRadius: textShadowRadius as any, textShadowOffset: { width: 0, height: 0 } }]}>
      {text}
    </Animated.Text>
  );
}
