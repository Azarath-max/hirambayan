import { useRef, useState } from "react";
import { ScrollView, StyleSheet, Text, View, type ScrollViewProps } from "react-native";
import { HoverPressable } from "./HoverPressable";

export function useScrollToTop() {
  const ref = useRef<any>(null);
  const [show, setShow] = useState(false);
  const onScroll: NonNullable<ScrollViewProps["onScroll"]> = (e) => {
    const y = e.nativeEvent.contentOffset.y;
    const next = y > 450;
    if (next !== show) setShow(next);
  };
  const scrollToTop = () => ref.current?.scrollTo({ y: 0, animated: true });
  return { ref, show, onScroll, scrollToTop };
}

export function ScrollTopButton({ visible, onPress }: { visible: boolean; onPress: () => void }) {
  if (!visible) return null;
  return (
    <View style={styles.wrap} pointerEvents="box-none">
      <HoverPressable style={styles.btn} onPress={onPress} accessibilityRole="button" accessibilityLabel="Scroll to top">
        <Text style={styles.text}>↑ Top</Text>
      </HoverPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: "absolute", right: 16, bottom: 20 },
  btn: { backgroundColor: "#1E5B3F", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: "#2A6A4C", shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 3 },
  text: { color: "#FFF9EF", fontWeight: "800", fontSize: 12 },
});
