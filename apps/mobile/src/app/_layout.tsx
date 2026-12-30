import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Text, View } from "react-native";
import { AuthProvider } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";
import { colors } from "../theme";

function BrandTitle() {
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

function BackHome() {
  const router = useRouter();
  return (
    <HoverPressable
      onPress={() => {
        if (router.canGoBack()) router.back();
        else router.replace("/");
      }}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Go back home"
      style={({ pressed }: { pressed: boolean }) => ({
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: pressed ? "#EAF4EC" : "transparent",
        marginLeft: -4,
        marginRight: 4,
      })}
    >
      <Text style={{ color: colors.primary, fontSize: 24, lineHeight: 28, marginTop: -2 }}>‹</Text>
    </HoverPressable>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.canvas },
          headerShadowVisible: false,
          headerTintColor: colors.primary,
          headerTitleStyle: { color: colors.ink, fontWeight: "800", fontSize: 17 },
          contentStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Stack.Screen name="index" options={{ headerTitle: () => <BrandTitle /> }} />
        <Stack.Screen name="account" options={{ title: "Account", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="settings" options={{ title: "Settings", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="borrow" options={{ title: "Hiram Request", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="borrow-success" options={{ title: "Request Sent", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="list-item" options={{ title: "Post Item", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="post-success" options={{ title: "Item Posted", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="my-bookings" options={{ title: "My Bookings", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="report" options={{ title: "Report Issue", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="messages" options={{ title: "Messages", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="admin-reports" options={{ title: "Reports (Admin)", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="admin-users" options={{ title: "Users (Admin)", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="terms" options={{ title: "Terms of Use", headerLeft: () => <BackHome /> }} />
        <Stack.Screen name="privacy" options={{ title: "Privacy Policy", headerLeft: () => <BackHome /> }} />
      </Stack>
    </AuthProvider>
  );
}
