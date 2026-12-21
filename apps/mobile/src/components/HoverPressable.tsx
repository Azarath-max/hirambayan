import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";

type Props = Omit<PressableProps, "style"> & {
  style?: PressableProps["style"];
  hoverStyle?: StyleProp<ViewStyle>;
};

export function HoverPressable({ style, hoverStyle, disabled, ...props }: Props) {
  return (
    <Pressable
      {...props}
      disabled={disabled}
      style={(state: any) => {
        const base = typeof style === "function" ? (style as any)(state) : style;
        const hovered = state?.hovered;
        return [
          base,
          hovered && !disabled ? [{ opacity: 0.92, transform: [{ translateY: -1 }] }, hoverStyle] : null,
          state?.pressed && !disabled ? { opacity: 0.82 } : null,
          disabled ? { opacity: 0.6 } : null,
        ];
      }}
    />
  );
}
