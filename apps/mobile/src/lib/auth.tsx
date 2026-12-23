import { createContext, useContext, useEffect, useMemo, useState } from "react";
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

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setAuth(loadStored());
    setReady(true);
  }, []);

  function setAndStore(value: AuthState) {
    setAuth(value);
    saveStored(value);
  }

  async function login(name: string, password: string) {
    const res = await safeFetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, password }),
    });
    if (!res.ok) throw new Error(await readError(res));
    const data = (await res.json()) as { token: string; user: AuthUser };
    setAndStore({ token: data.token, user: data.user });
  }

  async function register(input: { name: string; password: string; area?: string; termsAccepted?: boolean }) {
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
  }

  function logout() { setAndStore(null); }

  async function authFetch(path: string, init: RequestInit = {}) {
    const headers = new Headers(init.headers || {});
    if (auth?.token) headers.set("Authorization", `Bearer ${auth.token}`);
    return safeFetch(`${API_BASE_URL}${path}`, { ...init, headers });
  }

  async function refreshMe() {
    if (!auth?.token) return;
    const res = await authFetch("/auth/me");
    if (res.status === 401) { setAndStore(null); return; }
    if (!res.ok) return;
    const data = (await res.json()) as { user: AuthUser };
    setAndStore({ token: auth.token, user: data.user });
  }

  const value = useMemo(() => ({ auth, ready, login, register, logout, refreshMe, authFetch }), [auth, ready]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export { API_BASE_URL };
