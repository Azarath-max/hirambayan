import { useState } from "react";
import { Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuth } from "../lib/auth";

export default function AccountScreen() {
  const { auth, login, register, logout } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [area, setArea] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      if (mode === "register") {
        await register({ name, pin, area: area.trim() || undefined });
        Alert.alert("Account created", "Welcome to HiramBayan!");
      } else {
        await login(name, pin);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  if (auth) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.title}>Hi, {auth.user.name}</Text>
            <Text style={styles.muted}>Area: {auth.user.area || "—"}</Text>
            <Text style={styles.muted}>Trust score: {auth.user.trustScore ?? 100}</Text>
            <Pressable style={styles.secondaryBtn} onPress={logout}><Text style={styles.secondaryBtnText}>Log out</Text></Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Easy & safe</Text>
          <Text style={styles.title}>{mode === "register" ? "Create your account" : "Welcome back"}</Text>
          <Text style={styles.subtitle}>Just your full name and a PIN. Quick sign up, no hassle.</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Pressable onPress={() => setMode("register")} style={[styles.chip, mode === "register" && styles.chipActive]}>
              <Text style={[styles.chipText, mode === "register" && styles.chipTextActive]}>Create account</Text>
            </Pressable>
            <Pressable onPress={() => setMode("login")} style={[styles.chip, mode === "login" && styles.chipActive]}>
              <Text style={[styles.chipText, mode === "login" && styles.chipTextActive]}>Log in</Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Full name {mode === "register" ? "(required)" : ""}</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Juan Dela Cruz" autoCapitalize="words" />
          {mode === "register" && <Text style={styles.hint}>For safety, use your real full name.</Text>}

          <Text style={styles.label}>PIN (4-6 digits)</Text>
          <TextInput style={styles.input} value={pin} onChangeText={setPin} placeholder="e.g. 1234" keyboardType="number-pad" secureTextEntry maxLength={6} />

          {mode === "register" && (
            <>
              <Text style={styles.label}>Area / City (optional)</Text>
              <TextInput style={styles.input} value={area} onChangeText={setArea} placeholder="e.g. Quezon City / Cebu" />
            </>
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable style={[styles.button, busy && styles.buttonDisabled]} onPress={() => void submit()} disabled={busy}>
            <Text style={styles.buttonText}>{busy ? "Please wait..." : mode === "register" ? "Create account" : "Log in"}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFF8EE" },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  hero: { backgroundColor: "#1F6F4A", borderRadius: 20, padding: 20, gap: 8 },
  eyebrow: { color: "#F9D77E", fontWeight: "800", fontSize: 12, textTransform: "uppercase" },
  title: { color: "#FFFDF7", fontSize: 30, fontWeight: "900" },
  subtitle: { color: "#EAF4EC", fontSize: 14, lineHeight: 21 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  row: { flexDirection: "row", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: "#FFF8EE", borderWidth: 1, borderColor: "#E6D6B8" },
  chipActive: { backgroundColor: "#1F6F4A", borderColor: "#1F6F4A" },
  chipText: { color: "#5B3A1A", fontWeight: "700", fontSize: 13 },
  chipTextActive: { color: "#FFFDF7" },
  label: { fontSize: 13, fontWeight: "700", color: "#5B3A1A" },
  input: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFCF7", color: "#2D241C" },
  hint: { fontSize: 12, color: "#7A6A5A" },
  error: { color: "#B33A2B", fontSize: 13 },
  muted: { fontSize: 14, color: "#5A4A3A" },
  button: { backgroundColor: "#F2B94B", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 4 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#3D2A10", fontWeight: "800", fontSize: 15 },
  secondaryBtn: { marginTop: 8, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, backgroundColor: "#FFF1D6" },
  secondaryBtnText: { color: "#6A4A1E", fontWeight: "800" },
});
