import { Text, View } from "react-native";
import { colors } from "../theme";

export function BrandTitle() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center" }}>
        <View style={{ width: 10, height: 10, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: colors.accent, marginBottom: 2 }} />
        <View style={{ width: 14, height: 8, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: colors.surfaceWarm }} />
      </View>
      <View>
        <Text style={{ fontSize: 19, fontWeight: "900", color: colors.primary, letterSpacing: 0.2 }}>HiramBayan</Text>
        <Text style={{ fontSize: 10, fontWeight: "800", color: colors.ink, opacity: 0.65, letterSpacing: 0.3, marginTop: -2 }}>Hiraman ng Bayan</Text>
      </View>
    </View>
  );
}
