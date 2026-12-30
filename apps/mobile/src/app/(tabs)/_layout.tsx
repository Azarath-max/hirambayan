import { Tabs } from "expo-router";
import { BrandTitle } from "../../components/BrandTitle";
import { TabIcon } from "../../components/TabIcon";
import { useMessages } from "../../lib/messages";
import { useLandingGate } from "../../lib/landingGate";
import { useLang, type Lang } from "../../lib/lang";
import { colors } from "../../theme";

type TabsCopy = {
  home: string;
  messages: string;
  bookings: string;
  account: string;
  messagesTitle: string;
  bookingsTitle: string;
  accountTitle: string;
  messagesA11y: (unread: number) => string;
};

const COPY: Record<Lang, TabsCopy> = {
  taglish: {
    home: "Home",
    messages: "Mensahe",
    bookings: "Bookings",
    account: "Account",
    messagesTitle: "Mensahe",
    bookingsTitle: "My Bookings",
    accountTitle: "Account",
    messagesA11y: (unread) => `Mensahe, ${unread} unread`,
  },
  tagalog: {
    home: "Bahay",
    messages: "Mensahe",
    bookings: "Mga Booking",
    account: "Account",
    messagesTitle: "Mensahe",
    bookingsTitle: "Mga Booking Ko",
    accountTitle: "Account",
    messagesA11y: (unread) => `Mensahe, ${unread} hindi pa nababasa`,
  },
  bisaya: {
    home: "Balay",
    messages: "Mensahe",
    bookings: "Mga Booking",
    account: "Account",
    messagesTitle: "Mensahe",
    bookingsTitle: "Akong mga Booking",
    accountTitle: "Account",
    messagesA11y: (unread) => `Mensahe, ${unread} wala pa nabasa`,
  },
  ilocano: {
    home: "Balay",
    messages: "Mensahe",
    bookings: "Dagiti Booking",
    account: "Account",
    messagesTitle: "Mensahe",
    bookingsTitle: "Dagiti Booking ko",
    accountTitle: "Account",
    messagesA11y: (unread) => `Mensahe, ${unread} saan pay nabasa`,
  },
  english: {
    home: "Home",
    messages: "Messages",
    bookings: "Bookings",
    account: "Account",
    messagesTitle: "Messages",
    bookingsTitle: "My Bookings",
    accountTitle: "Account",
    messagesA11y: (unread) => `Messages, ${unread} unread`,
  },
};

export default function TabsLayout() {
  const { unreadTotal } = useMessages();
  const landingGate = useLandingGate();
  const lang = useLang();
  const t = COPY[lang];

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
          title: t.home,
          headerTitle: () => <BrandTitle />,
          tabBarIcon: ({ color }) => <TabIcon name="home" color={color} />,
        }}
      />
      <Tabs.Screen
        name="messages"
        options={{
          title: t.messages,
          headerTitle: t.messagesTitle,
          tabBarIcon: ({ color }) => <TabIcon name="messages" color={color} />,
          tabBarBadge: unreadTotal > 0 ? (unreadTotal > 99 ? "99+" : unreadTotal) : undefined,
          tabBarAccessibilityLabel: unreadTotal > 0 ? t.messagesA11y(unreadTotal) : t.messages,
        }}
      />
      <Tabs.Screen
        name="my-bookings"
        options={{
          title: t.bookings,
          headerTitle: t.bookingsTitle,
          tabBarIcon: ({ color }) => <TabIcon name="bookings" color={color} />,
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: t.account,
          headerTitle: t.accountTitle,
          tabBarIcon: ({ color }) => <TabIcon name="account" color={color} />,
        }}
      />
    </Tabs>
  );
}
