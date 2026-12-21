import { Link, Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Pressable, Text, View } from "react-native";
import { AuthProvider } from "../lib/auth";

function BrandTitle() {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
      <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: "#1E5B3F", alignItems: "center", justifyContent: "center" }}>
        <View style={{ width: 10, height: 10, borderTopLeftRadius: 5, borderTopRightRadius: 5, backgroundColor: "#E7B24A", marginBottom: 2 }} />
        <View style={{ width: 14, height: 8, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, backgroundColor: "#FFF9EF" }} />
      </View>
      <Text style={{ fontSize: 18, fontWeight: "900", color: "#1E5B3F", letterSpacing: 0.2 }}>HiramBayan</Text>
    </View>
  );
}

function HomeLink() {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => {
        if (router.canGoBack()) router.back();
        else router.replace("/");
      }}
      style={{ paddingVertical: 6, paddingRight: 10, paddingLeft: 2 }}
    >
      <Text style={{ color: "#1E5B3F", fontWeight: "800", fontSize: 14 }}>← Back</Text>
    </Pressable>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#F6F1E8" },
          headerShadowVisible: false,
          headerTintColor: "#1E5B3F",
          contentStyle: { backgroundColor: "#F6F1E8" },
        }}
      >
        <Stack.Screen name="index" options={{ headerTitle: () => <BrandTitle /> }} />
        <Stack.Screen name="account" options={{ title: "Account", headerLeft: () => <HomeLink /> }} />
        <Stack.Screen name="settings" options={{ title: "Settings", headerLeft: () => <HomeLink /> }} />
        <Stack.Screen name="borrow" options={{ title: "Hiram Request", headerLeft: () => <HomeLink /> }} />
        <Stack.Screen name="list-item" options={{ title: "Post Item", headerLeft: () => <HomeLink /> }} />
        <Stack.Screen name="my-bookings" options={{ title: "My Bookings", headerLeft: () => <HomeLink /> }} />
      </Stack>
    </AuthProvider>
  );
}
