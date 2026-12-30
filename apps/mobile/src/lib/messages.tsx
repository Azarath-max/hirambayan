import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AppState, Platform } from "react-native";
import { useAuth } from "./auth";

export type ThreadSummary = {
  bookingId: string;
  status: string;
  toolTitle: string;
  role: "borrower" | "owner";
  other: { id: string; name: string; area?: string | null };
  lastMessage: { id: string; body: string; createdAt: string; senderId: string; mine: boolean } | null;
  unreadCount: number;
};

type InboxResponse = {
  threads?: ThreadSummary[];
  unreadTotal?: number;
  error?: { message?: string };
};

type InboxState = {
  token: string;
  threads: ThreadSummary[];
  unreadTotal: number;
  loading: boolean;
  error: string | null;
};

type MessagesContextValue = {
  threads: ThreadSummary[];
  unreadTotal: number;
  loading: boolean;
  error: string | null;
  refresh: (quiet?: boolean) => Promise<void>;
};

const MessagesContext = createContext<MessagesContextValue | null>(null);

export function MessagesProvider({ children }: { children: React.ReactNode }) {
  const { auth, authFetch } = useAuth();
  const token = auth?.token ?? "";
  const [state, setState] = useState<InboxState>({
    token: "",
    threads: [],
    unreadTotal: 0,
    loading: false,
    error: null,
  });

  const refresh = useCallback(async (quiet = false) => {
    if (!token) return;
    if (!quiet) {
      setState((prev) =>
        prev.token === token
          ? { ...prev, loading: true, error: null }
          : { token, threads: [], unreadTotal: 0, loading: true, error: null },
      );
    }
    try {
      const res = await authFetch("/bookings/messages/threads");
      const data = (await res.json().catch(() => ({}))) as InboxResponse;
      if (!res.ok) {
        const message = data.error?.message ?? "Could not load messages.";
        setState((prev) =>
          prev.token === token
            ? { ...prev, loading: false, error: message }
            : { token, threads: [], unreadTotal: 0, loading: false, error: message },
        );
        return;
      }
      setState({
        token,
        threads: data.threads ?? [],
        unreadTotal: data.unreadTotal ?? 0,
        loading: false,
        error: null,
      });
    } catch {
      setState((prev) =>
        prev.token === token
          ? { ...prev, loading: false, error: "Network error while loading messages." }
          : { token, threads: [], unreadTotal: 0, loading: false, error: "Network error while loading messages." },
      );
    }
  }, [token, authFetch]);

  useEffect(() => {
    if (!token) return;
    const initial = setTimeout(() => { void refresh(true); }, 0);
    const timer = setInterval(() => { void refresh(true); }, 15_000);
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "active") void refresh(true);
    });
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
      sub.remove();
    };
  }, [token, refresh]);

  const active = !!token && state.token === token;
  const threads = useMemo(() => (active ? state.threads : []), [active, state.threads]);
  const unreadTotal = active ? state.unreadTotal : 0;
  const loading = !!token && (active ? state.loading : true);
  const error = active ? state.error : null;

  useEffect(() => {
    if (Platform.OS === "web") return;
    void import("expo-notifications")
      .then((Notifications) => Notifications.setBadgeCountAsync(unreadTotal))
      .catch(() => {});
  }, [unreadTotal]);

  const value = useMemo(
    () => ({ threads, unreadTotal, loading, error, refresh }),
    [threads, unreadTotal, loading, error, refresh],
  );
  return <MessagesContext.Provider value={value}>{children}</MessagesContext.Provider>;
}

export function useMessages() {
  const ctx = useContext(MessagesContext);
  if (!ctx) throw new Error("useMessages must be used within MessagesProvider");
  return ctx;
}
