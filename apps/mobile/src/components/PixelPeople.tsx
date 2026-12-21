import { StyleSheet, View } from "react-native";

type Props = { size?: number; opacity?: number };

function PixelPerson({ x, y, shirt, hat, pants = "#5B4636", skin = "#D8B48A", size = 2 }: { x: number; y: number; shirt: string; hat?: string; pants?: string; skin?: string; size?: number }) {
  const p = (dx: number, dy: number, w: number, h: number, color: string) => (
    <View key={`${dx}-${dy}-${color}`} style={{ position: "absolute", left: x + dx * size, top: y + dy * size, width: w * size, height: h * size, backgroundColor: color }} />
  );
  return (
    <>
      {hat ? p(1, 0, 4, 1, hat) : null}
      {p(2, hat ? 1 : 0, 2, 1, skin)}
      {p(1, hat ? 2 : 1, 4, 1, skin)}
      {p(1, hat ? 3 : 2, 4, 3, shirt)}
      {p(1, hat ? 6 : 5, 1, 2, pants)}
      {p(4, hat ? 6 : 5, 1, 2, pants)}
      {p(0, hat ? 3 : 2, 1, 2, skin)}
      {p(5, hat ? 3 : 2, 1, 2, skin)}
    </>
  );
}

export function PixelPeopleBanner({ opacity = 0.55, size = 2 }: Props) {
  // Tiny bayanihan scene: neighbors carrying/helping (simple, not cluttered)
  return (
    <View style={[styles.wrap, { opacity, height: 12 * size }]} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.row}>
        <View style={{ width: 170, height: 12 * size }}>
          <PixelPerson x={0} y={2 * size} size={size} shirt="#4FAE7A" hat="#E7B24A" />
          <PixelPerson x={18 * size} y={1 * size} size={size} shirt="#D97B4A" />
          <PixelPerson x={36 * size} y={2 * size} size={size} shirt="#5B8FD9" hat="#8A5A3A" />
          <PixelPerson x={58 * size} y={2 * size} size={size} shirt="#E7B24A" />
          {/* tiny "box" being carried (bayanihan/helping) */}
          <View style={{ position: "absolute", left: 28 * size, top: 4 * size, width: 8 * size, height: 4 * size, backgroundColor: "#C89B5A", borderRadius: 1 }} />
        </View>
      </View>
    </View>
  );
}

export function PixelPeopleCorner({ opacity = 0.35, size = 2 }: Props) {
  return (
    <View style={{ width: 90, height: 12 * size, opacity }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <PixelPerson x={0} y={2 * size} size={size} shirt="#F3D27A" hat="#1E5B3F" />
      <PixelPerson x={16 * size} y={2 * size} size={size} shirt="#4FAE7A" />
      <PixelPerson x={32 * size} y={1 * size} size={size} shirt="#D97B4A" hat="#E7B24A" />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", overflow: "hidden", alignItems: "flex-end" },
  row: { width: "100%", alignItems: "flex-end", paddingRight: 8 },
});
