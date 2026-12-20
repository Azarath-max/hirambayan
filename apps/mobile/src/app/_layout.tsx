import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { AuthProvider } from "../lib/auth";

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#FFF8EE" },
          headerShadowVisible: false,
          headerTintColor: "#5B3A1A",
          contentStyle: { backgroundColor: "#FFF8EE" },
        }}
      >
        <Stack.Screen name="index" options={{ title: "HiramBayan" }} />
        <Stack.Screen name="account" options={{ title: "Account" }} />
        <Stack.Screen name="settings" options={{ title: "Settings" }} />
        <Stack.Screen name="borrow" options={{ title: "Hiram Request" }} />
        <Stack.Screen name="list-item" options={{ title: "Post Item" }} />
        <Stack.Screen name="my-bookings" options={{ title: "My Bookings" }} />
      </Stack>
    </AuthProvider>
  );
}
