import { useEffect, useState } from "react";
import { Animated, Text, type TextStyle, type StyleProp } from "react-native";
import { trustLabel, trustTier } from "../lib/trust";

export function TrustScoreText({ score, style, showLabel = true }: { score: number; style?: StyleProp<TextStyle>; showLabel?: boolean }) {
  const [pulse] = useState(() => new Animated.Value(0));
  const isGold = score >= 100;
  const isRisk = score <= 25;

  useEffect(() => {
    if (!isGold && !isRisk) return;
    // Gold: soft gradient-like glow. Risk: red warning glow.
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 1600, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 0, duration: 1600, useNativeDriver: false }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [pulse, isGold, isRisk]);

  const tier = trustTier(score);
  const text = showLabel ? trustLabel(score) : String(score);
  const color = isGold
    ? pulse.interpolate({ inputRange: [0, 1], outputRange: ["#F2C14E", "#FFE8A3"] })
    : isRisk
      ? pulse.interpolate({ inputRange: [0, 1], outputRange: ["#FF4D4D", "#FFB0B0"] })
      : tier.color;

  const textShadowRadius = isGold
    ? pulse.interpolate({ inputRange: [0, 1], outputRange: [6, 16] })
    : isRisk
      ? pulse.interpolate({ inputRange: [0, 1], outputRange: [2, 12] })
      : 0;
  const textShadowColor = isGold
    ? "rgba(255, 196, 48, 0.85)"
    : isRisk
      ? "rgba(255, 60, 60, 0.9)"
      : "transparent";

  if (!isGold && !isRisk) {
    return <Text style={[{ fontWeight: "800" }, style, { color: tier.color }]}>{text}</Text>;
  }

  return (
    <Animated.Text style={[{ fontWeight: "900" }, style, { color: color as any, textShadowColor, textShadowRadius: textShadowRadius as any, textShadowOffset: { width: 0, height: 0 } }]}>
      {text}
    </Animated.Text>
  );
}
