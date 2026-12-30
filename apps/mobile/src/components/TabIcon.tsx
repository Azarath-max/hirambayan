import { StyleSheet, View, type ColorValue } from "react-native";

type TabIconName = "home" | "messages" | "bookings" | "account";

export function TabIcon({ name, color }: { name: TabIconName; color: ColorValue }) {
  if (name === "home") {
    return (
      <View style={styles.wrap}>
        <View style={[styles.roof, { borderBottomColor: color }]} />
        <View style={[styles.houseBase, { borderColor: color }]} />
      </View>
    );
  }
  if (name === "messages") {
    return (
      <View style={styles.wrap}>
        <View style={[styles.bubble, { borderColor: color }]}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <View style={[styles.dot, { backgroundColor: color }]} />
          <View style={[styles.dot, { backgroundColor: color }]} />
        </View>
        <View style={[styles.tail, { borderColor: color }]} />
      </View>
    );
  }
  if (name === "bookings") {
    return (
      <View style={[styles.wrap, styles.list]}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={styles.listRow}>
            <View style={[styles.bullet, { backgroundColor: color }]} />
            <View style={[styles.line, { backgroundColor: color }]} />
          </View>
        ))}
      </View>
    );
  }
  return (
    <View style={styles.wrap}>
      <View style={[styles.head, { borderColor: color }]} />
      <View style={[styles.shoulders, { borderColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 22, height: 22, alignItems: "center", justifyContent: "center" },
  roof: {
    width: 0,
    height: 0,
    borderLeftWidth: 10,
    borderRightWidth: 10,
    borderBottomWidth: 9,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  houseBase: {
    width: 16,
    height: 9,
    borderWidth: 2,
    borderTopWidth: 0,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
    marginTop: -1,
  },
  bubble: {
    width: 21,
    height: 15,
    borderRadius: 6,
    borderWidth: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    marginTop: -2,
  },
  dot: { width: 2.5, height: 2.5, borderRadius: 2 },
  tail: {
    width: 5,
    height: 5,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
    transform: [{ rotate: "-45deg" }],
    marginTop: -2,
    marginRight: 10,
  },
  list: { gap: 3, justifyContent: "center" },
  listRow: { flexDirection: "row", alignItems: "center", gap: 4, width: 20 },
  bullet: { width: 4, height: 4, borderRadius: 2 },
  line: { flex: 1, height: 2, borderRadius: 1 },
  head: { width: 7, height: 7, borderRadius: 4, borderWidth: 2, marginBottom: 2 },
  shoulders: {
    width: 17,
    height: 9,
    borderWidth: 2,
    borderBottomWidth: 0,
    borderTopLeftRadius: 9,
    borderTopRightRadius: 9,
  },
});
