import { Tabs } from "expo-router";
import { BrandTitle } from "../../components/BrandTitle";
import { TabIcon } from "../../components/TabIcon";
import { useMessages } from "../../lib/messages";
import { useLandingGate } from "../../lib/landingGate";
import { colors } from "../../theme";

export default function TabsLayout() {
  const { unreadTotal } = useMessages();
  const landingGate = useLandingGate();

  return (
    <Tabs
      screenOptions={{
        headerShown: !landingGate,
        headerStyle: { backgroundColor: colors.canvas },
        headerShadowVisible: false,
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.ink, fontWeight: "800", fontSize: 17 },
        sceneStyle: { backgroundColor: colors.canvas },
        tabBarStyle: landingGate
          ? { display: "none" }
          : { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "800" },
        tabBarBadgeStyle: { backgroundColor: colors.danger, color: "#FFFFFF", fontSize: 10, fontWeight: "800" },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          headerTitle: () => <BrandTitle />,
          tabBarIcon: ({ color }) => <TabIcon name="home" color={color} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: "Messages",
          headerTitle: "Messages",
          tabBarIcon: ({ color }) => <TabIcon name="messages" color={color} />,
          tabBarBadge: unreadTotal > 0 ? (unreadTotal > 99 ? "99+" : unreadTotal) : undefined,
          tabBarAccessibilityLabel: unreadTotal > 0 ? `Messages, ${unreadTotal} unread` : "Messages",
        }}
      />
      <Tabs.Screen
        name="my-bookings"
        options={{
          title: "Bookings",
          headerTitle: "My Bookings",
          tabBarIcon: ({ color }) => <TabIcon name="bookings" color={color} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          headerTitle: "Account",
          tabBarIcon: ({ color }) => <TabIcon name="account" color={color} />,
        }}
      />
    </Tabs>
  );
}
