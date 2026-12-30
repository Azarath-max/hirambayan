import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { AppState, Platform } from "react-native";
import { useAuth } from "./auth";

export type HandoffUpdateItem = {
  id: string;
  bookingId: string;
  type: string; // FORM_SENT | FORM_UPDATED | CONFIRMED | CHANGE_REQUESTED
  body: string | null;
  createdAt: string;
  readAt: string | null;
  actor: { id: string; name: string };
  toolTitle: string;
  status: string;
  handoffDetailsStatus: string;
  role: "borrower" | "owner";
  other: { id: string; name: string; area?: string | null };
};

type InboxResponse = {
  updates?: HandoffUpdateItem[];
  unreadTotal?: number;
  error?: { message?: string };
};

type InboxState = {
  token: string;
  updates: HandoffUpdateItem[];
  unreadTotal: number;
  loading: boolean;
  error: boolean;
};

type MessagesContextValue = {
  updates: HandoffUpdateItem[];
  unreadTotal: number;
  loading: boolean;
  error: boolean;
  refresh: (quiet?: boolean) => Promise<void>;
};

const MessagesContext = createContext<MessagesContextValue | null>(null);

export function MessagesProvider({ children }: { children: React.ReactNode }) {
  const { auth, authFetch } = useAuth();
  const token = auth?.token ?? "";
  const [state, setState] = useState<InboxState>({
    token: "",
    updates: [],
    unreadTotal: 0,
    loading: false,
    error: false,
  });

  const refresh = useCallback(async (quiet = false) => {
    if (!token) return;
    if (!quiet) {
      setState((prev) =>
        prev.token === token
          ? { ...prev, loading: true, error: false }
          : { token, updates: [], unreadTotal: 0, loading: true, error: false },
      );
    }
    try {
      const res = await authFetch("/bookings/handoff-updates");
      const data = (await res.json().catch(() => ({}))) as InboxResponse;
      if (!res.ok) {
        setState((prev) =>
          prev.token === token
            ? { ...prev, loading: false, error: true }
            : { token, updates: [], unreadTotal: 0, loading: false, error: true },
        );
        return;
      }
      setState({
        token,
        updates: data.updates ?? [],
        unreadTotal: data.unreadTotal ?? 0,
        loading: false,
        error: false,
      });
    } catch {
      setState((prev) =>
        prev.token === token
          ? { ...prev, loading: false, error: true }
          : { token, updates: [], unreadTotal: 0, loading: false, error: true },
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
  const updates = useMemo(() => (active ? state.updates : []), [active, state.updates]);
  const unreadTotal = active ? state.unreadTotal : 0;
  const loading = !!token && (active ? state.loading : true);
  const error = active ? state.error : false;

  useEffect(() => {
    if (Platform.OS === "web") return;
    void import("expo-notifications")
      .then((Notifications) => Notifications.setBadgeCountAsync(unreadTotal))
      .catch(() => {});
  }, [unreadTotal]);

  const value = useMemo(
    () => ({ updates, unreadTotal, loading, error, refresh }),
    [updates, unreadTotal, loading, error, refresh],
  );
  return <MessagesContext.Provider value={value}>{children}</MessagesContext.Provider>;
}

export function useMessages() {
  const ctx = useContext(MessagesContext);
  if (!ctx) throw new Error("useMessages must be used within MessagesProvider");
  return ctx;
}
