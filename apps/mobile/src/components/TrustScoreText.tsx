import { useEffect, useRef } from "react";
import { Animated, Text, type TextStyle, type StyleProp } from "react-native";
import { trustLabel, trustTier } from "../lib/trust";

export function TrustScoreText({ score, style, showLabel = true }: { score: number; style?: StyleProp<TextStyle>; showLabel?: boolean }) {
  const pulse = useRef(new Animated.Value(0)).current;
  const isGold = score >= 100;
  const isRisk = score <= 25;

  useEffect(() => {
    if (!isGold && !isRisk) return;
    // Gold: gentle twinkle for a sparkly/glitter feel. Risk: slower red warning glow.
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: isGold ? 900 : 700, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 0, duration: isGold ? 1100 : 700, useNativeDriver: false }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [pulse, isGold, isRisk]);

  const tier = trustTier(score);
  const text = showLabel ? trustLabel(score) : String(score);
  const color = isGold
    ? pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: ["#D89B00", "#FFF6A9", "#FFE06A"] })
    : isRisk
      ? pulse.interpolate({ inputRange: [0, 1], outputRange: ["#FF4D4D", "#FFB0B0"] })
      : tier.color;

  const textShadowRadius = isGold
    ? pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 18, 8] })
    : isRisk
      ? pulse.interpolate({ inputRange: [0, 1], outputRange: [2, 12] })
      : 0;
  const textShadowColor = isGold
    ? (pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: ["rgba(255,200,60,0.55)", "rgba(255,255,210,1)", "rgba(255,215,90,0.9)"] }) as any)
    : isRisk
      ? "rgba(255, 60, 60, 0.9)"
      : "transparent";
  const scale = isGold ? pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.08, 1.02] }) : 1;

  if (!isGold && !isRisk) {
    return <Text style={[{ fontWeight: "800" }, style, { color: tier.color }]}>{text}</Text>;
  }

  return (
    <Animated.Text style={[{ fontWeight: "900" }, style, { color: color as any, textShadowColor, textShadowRadius: textShadowRadius as any, textShadowOffset: { width: 0, height: 0 }, ...(isGold ? { transform: [{ scale: scale as any }] } : {}) }]}>
      {text}
    </Animated.Text>
  );
}
