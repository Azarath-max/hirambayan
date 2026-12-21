import AsyncStorage from "@react-native-async-storage/async-storage";

export async function getPref(key: string): Promise<string | null> {
  try {
    const v = await AsyncStorage.getItem(key);
    if (v != null) return v;
  } catch {}
  try { return (globalThis as any).localStorage?.getItem(key) ?? null; } catch { return null; }
}

export async function setPref(key: string, value: string): Promise<void> {
  try { await AsyncStorage.setItem(key, value); } catch {}
  try { (globalThis as any).localStorage?.setItem(key, value); } catch {}
}
