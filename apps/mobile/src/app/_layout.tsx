import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Text } from "react-native";
import { AuthProvider } from "../lib/auth";
import { MessagesProvider } from "../lib/messages";
import { HoverPressable } from "../components/HoverPressable";
import { NotificationObserver } from "../components/NotificationObserver";
import { colors } from "../theme";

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
      <MessagesProvider>
        <StatusBar style="dark" />
        <NotificationObserver />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: colors.canvas },
            headerShadowVisible: false,
            headerTintColor: colors.primary,
            headerTitleStyle: { color: colors.ink, fontWeight: "800", fontSize: 17 },
            contentStyle: { backgroundColor: colors.canvas },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="my-listings" options={{ title: "My listings", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="who-borrowed" options={{ title: "Who borrowed my items", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="settings" options={{ title: "Settings", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="borrow" options={{ title: "Hiram Request", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="borrow-success" options={{ title: "Request Sent", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="list-item" options={{ title: "Post Item", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="post-success" options={{ title: "Item Posted", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="report" options={{ title: "Report Issue", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="handoff" options={{ title: "Handoff details", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="messages-thread" options={{ headerShown: false }} />
          <Stack.Screen name="admin-reports" options={{ title: "Reports (Admin)", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="admin-users" options={{ title: "Users (Admin)", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="terms" options={{ title: "Terms of Use", headerLeft: () => <BackHome /> }} />
          <Stack.Screen name="privacy" options={{ title: "Privacy Policy", headerLeft: () => <BackHome /> }} />
        </Stack>
      </MessagesProvider>
    </AuthProvider>
  );
}
