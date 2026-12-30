import { useState } from "react";
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { HoverPressable } from "../components/HoverPressable";
import { useAuth } from "../lib/auth";

type Lang = "taglish" | "bisaya" | "tagalog" | "ilocano" | "english";
const LANGS: { key: Lang; label: string; sample: string }[] = [
  { key: "taglish", label: "Taglish", sample: "Hiram ng gamit, tulong sa kapitbahay." },
  { key: "tagalog", label: "Tagalog", sample: "Hiram ng gamit, tulong sa kapitbahay." },
  { key: "bisaya", label: "Bisaya", sample: "Hulam og gamit, tabang sa silingan." },
  { key: "ilocano", label: "Ilocano", sample: "Agbulod ti gamit, tulong kadagiti karruba." },
  { key: "english", label: "English", sample: "Borrow tools, help your neighbor." },
];
const KEY = "hirambayan_lang";

function readLang(): Lang {
  try { const v = (globalThis as any).localStorage?.getItem(KEY); if (v && LANGS.some(l => l.key === v)) return v as Lang; } catch {}
  return "taglish";
}

export default function SettingsScreen() {
  const { auth, authFetch, logout } = useAuth();
  const [lang, setLang] = useState<Lang>(() => readLang());
  const [showDelete, setShowDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function choose(next: Lang) {
    setLang(next);
    try { (globalThis as any).localStorage?.setItem(KEY, next); } catch {}
  }

  async function deleteAccount() {
    if (!auth) return;
    if (!deletePassword) { Alert.alert("Password required", "Enter your password to delete your account."); return; }
    setBusy(true);
    setError(null);
    try {
      const res = await authFetch("/auth/me", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: deletePassword }) });
      const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) throw new Error(data.error?.message ?? "Could not delete account.");
      setShowDelete(false);
      setDeletePassword("");
      logout();
      Alert.alert("Account deleted", "Your account was anonymized and you were signed out.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete account.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>Language</Text>
          <Text style={styles.muted}>Choose how HiramBayan speaks to you.</Text>
          <View style={{ gap: 10, marginTop: 6 }}>
            {LANGS.map((l) => {
              const active = l.key === lang;
              return (
                <HoverPressable key={l.key} onPress={() => choose(l.key)} style={[styles.option, active && styles.optionActive]}>
                  <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>{l.label}</Text>
                  <Text style={[styles.optionSample, active && styles.optionLabelActive]}>{l.sample}</Text>
                </HoverPressable>
              );
            })}
          </View>

          {auth ? (
            <>
              <View style={styles.divider} />
              <Text style={styles.muted}>Deleting your account is permanent. It anonymizes your profile, hides your active listings, and signs you out.</Text>
              <HoverPressable style={[styles.dangerBtn, showDelete && styles.cancelBtn]} onPress={() => { setError(null); setShowDelete((v) => !v); }}>
                <Text style={[styles.dangerBtnText, showDelete && styles.cancelBtnText]}>{showDelete ? "Cancel" : "Delete account"}</Text>
              </HoverPressable>
              {showDelete ? (
                <View style={styles.deleteBox}>
                  <Text style={styles.deleteTitle}>Confirm account deletion</Text>
                  <Text style={styles.muted}>Enter your password to confirm.</Text>
                  <TextInput style={styles.input} value={deletePassword} onChangeText={setDeletePassword} placeholder="Password" secureTextEntry />
                  {error ? <Text style={styles.errorText}>{error}</Text> : null}
                  <HoverPressable style={styles.dangerBtnSolid} onPress={() => void deleteAccount()} disabled={busy}>
                    <Text style={styles.dangerBtnSolidText}>{busy ? "Please wait..." : "Delete my account"}</Text>
                  </HoverPressable>
                </View>
              ) : null}
            </>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 8, borderWidth: 1, borderColor: "#ECDDC2" },
  title: { fontSize: 20, fontWeight: "800", color: "#2D241C" },
  muted: { fontSize: 13, color: "#6A5A45", lineHeight: 19 },
  option: { padding: 14, borderRadius: 14, borderWidth: 1, borderColor: "#E6D6B8", backgroundColor: "#FFFCF7", gap: 4 },
  optionActive: { backgroundColor: "#1E5B3F", borderColor: "#1E5B3F" },
  optionLabel: { fontSize: 15, fontWeight: "800", color: "#2D241C" },
  optionSample: { fontSize: 12, color: "#6A5A45" },
  optionLabelActive: { color: "#FFFDF7" },
  divider: { height: 1, backgroundColor: "#EFE2CC", marginVertical: 10 },
  dangerBtn: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: "#D9534F", backgroundColor: "#D9534F", alignSelf: "flex-start" },
  dangerBtnText: { color: "#FFF9EF", fontWeight: "800", fontSize: 13 },
  cancelBtn: { borderColor: "#E6D6B8", backgroundColor: "#FFFCF7" },
  cancelBtnText: { color: "#6A5A45" },
  dangerBtnSolid: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, backgroundColor: "#D9534F", alignItems: "center" },
  dangerBtnSolidText: { color: "#FFF9EF", fontWeight: "800" },
  deleteBox: { backgroundColor: "#FFF7F7", borderWidth: 1, borderColor: "#F0D4D4", borderRadius: 12, padding: 12, gap: 8 },
  deleteTitle: { fontSize: 14, fontWeight: "800", color: "#8B2E2E" },
  input: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 14, color: "#2D241C" },
  errorText: { color: "#B33A2B", fontSize: 12 },
});
