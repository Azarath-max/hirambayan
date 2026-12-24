import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Platform } from "react-native";
import Constants from "expo-constants";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ||
  "http://localhost:4000";
const STORAGE_KEY = "hirambayan_auth";
const DEVICE_KEY = "hirambayan_device_id";

async function getDeviceId(): Promise<string> {
  try {
    const existing = await AsyncStorage.getItem(DEVICE_KEY);
    if (existing) return existing;
  } catch {}
  let id = "";
  try {
    const c = (globalThis as any).crypto;
    if (c?.randomUUID) id = c.randomUUID();
  } catch {}
  if (!id) id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
  try { await AsyncStorage.setItem(DEVICE_KEY, id); } catch {}
  return id;
}

export type AuthUser = {
  id: string;
  name: string;
  email?: string | null;
  area?: string | null;
  bio?: string | null;
  avatarUrl?: string | null;
  role: string;
  trustScore?: number;
};

type AuthState = { token: string; user: AuthUser } | null;

type AuthContextValue = {
  auth: AuthState;
  ready: boolean;
  login: (name: string, password: string) => Promise<void>;
  register: (input: { name: string; password: string; area?: string; termsAccepted?: boolean }) => Promise<string | undefined>;
  logout: () => void;
  refreshMe: () => Promise<void>;
  authFetch: (path: string, init?: RequestInit) => Promise<Response>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function loadStored(): AuthState {
  try {
    const raw = (globalThis as any).localStorage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthState;
  } catch {
    return null;
  }
}

function saveStored(value: AuthState) {
  try {
    const ls = (globalThis as any).localStorage;
    if (!ls) return;
    if (value) ls.setItem(STORAGE_KEY, JSON.stringify(value));
    else ls.removeItem(STORAGE_KEY);
  } catch {}
}

async function readError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: { message?: string; details?: { fieldErrors?: Record<string, string[]> } } };
    const fieldErrors = data.error?.details?.fieldErrors;
    const firstField = fieldErrors ? Object.values(fieldErrors).flat()[0] : undefined;
    return firstField || data.error?.message || `Request failed (${res.status})`;
  } catch {
    return `Request failed (${res.status})`;
  }
}

async function safeFetch(input: string, init?: RequestInit): Promise<Response> {
  try {
    return await fetch(input, init);
  } catch {
    throw new Error("Can't reach the server. Check your connection or API URL.");
  }
}

async function syncPushToken(jwt: string): Promise<void> {
  if (Platform.OS === "web") return;
  try {
    const [Notifications, Device] = await Promise.all([import("expo-notifications"), import("expo-device")]);
    if (!Device.isDevice) return;

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "HiramBayan",
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: "#1E5B3F",
      });
    }

    const current = await Notifications.getPermissionsAsync();
    let status = current.status;
    if (status !== "granted") {
      const requested = await Notifications.requestPermissionsAsync();
      status = requested.status;
    }
    if (status !== "granted") return;

    const projectId =
      (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
      (Constants as unknown as { easConfig?: { projectId?: string } }).easConfig?.projectId;
    if (!projectId) return;

    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    if (!token) return;

    await fetch(`${API_BASE_URL}/auth/push-token`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${jwt}` },
      body: JSON.stringify({ expoPushToken: token }),
    });
  } catch {
    // Push is best-effort; app works without permissions or token.
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(() => loadStored());
  const ready = true;
  const token = auth?.token;

  useEffect(() => {
    if (Platform.OS === "web") return;
    void import("expo-notifications").then((Notifications) => {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldPlaySound: true,
          shouldSetBadge: false,
          shouldShowBanner: true,
          shouldShowList: true,
        }),
      });
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!token) return;
    void syncPushToken(token);
  }, [token]);

  const setAndStore = useCallback((value: AuthState) => {
    setAuth(value);
    saveStored(value);
  }, []);

  const login = useCallback(async (name: string, password: string) => {
    const res = await safeFetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password }),
    });
    if (!res.ok) throw new Error(await readError(res));
    const data = (await res.json()) as { token: string; user: AuthUser };
    setAndStore({ token: data.token, user: data.user });
  }, [setAndStore]);

  const register = useCallback(async (input: { name: string; password: string; area?: string; termsAccepted?: boolean }) => {
    const deviceId = await getDeviceId();
    const res = await safeFetch(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...input, deviceId }),
    });
    if (!res.ok) throw new Error(await readError(res));
    const data = (await res.json()) as { token: string; user: AuthUser; recoveryCode?: string };
    setAndStore({ token: data.token, user: data.user });
    return data.recoveryCode;
  }, [setAndStore]);

  const logout = useCallback(() => { setAndStore(null); }, [setAndStore]);

  const authFetch = useCallback(async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers || {});
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return safeFetch(`${API_BASE_URL}${path}`, { ...init, headers });
  }, [token]);

  const refreshMe = useCallback(async () => {
    if (!token) return;
    const res = await authFetch("/auth/me");
    if (res.status === 401) { setAndStore(null); return; }
    if (!res.ok) return;
    const data = (await res.json()) as { user: AuthUser };
    setAndStore({ token, user: data.user });
  }, [token, authFetch, setAndStore]);

  const value = useMemo(
    () => ({ auth, ready, login, register, logout, refreshMe, authFetch }),
    [auth, ready, login, register, logout, refreshMe, authFetch],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export { API_BASE_URL };
