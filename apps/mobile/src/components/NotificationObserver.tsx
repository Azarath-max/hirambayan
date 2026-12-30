import { useEffect } from "react";
import { Platform } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "../lib/auth";
import { useMessages } from "../lib/messages";

function bookingIdFromNotification(notification: any): string {
  const data = notification?.request?.content?.data;
  if (data && typeof data.bookingId === "string" && data.bookingId) return data.bookingId;
  const url = data && typeof data.url === "string" ? data.url : "";
  const match = url.match(/bookingId=([^&]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

export function NotificationObserver() {
  const router = useRouter();
  const { auth } = useAuth();
  const { refresh } = useMessages();

  useEffect(() => {
    if (Platform.OS === "web") return;
    let cancelled = false;
    let responseSub: { remove: () => void } | null = null;
    let receivedSub: { remove: () => void } | null = null;

    void import("expo-notifications")
      .then((Notifications) => {
        if (cancelled) return;
        const openFromNotification = (notification: any) => {
          const bookingId = bookingIdFromNotification(notification);
          if (!bookingId) return;
          if (!auth) {
            router.push("/messages");
            return;
          }
          router.push({ pathname: "/messages-thread", params: { bookingId } });
        };
        const handleResponse = (response: any) => {
          openFromNotification(response?.notification);
          void Notifications.clearLastNotificationResponseAsync().catch(() => {});
        };

        const last = Notifications.getLastNotificationResponse();
        if (last?.notification) handleResponse(last);

        responseSub = Notifications.addNotificationResponseReceivedListener(handleResponse);
        receivedSub = Notifications.addNotificationReceivedListener((notification) => {
          if (bookingIdFromNotification(notification)) void refresh(true);
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      responseSub?.remove();
      receivedSub?.remove();
    };
  }, [auth, refresh, router]);

  return null;
}
