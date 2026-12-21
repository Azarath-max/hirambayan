import { useEffect, useState } from "react";
import { Alert, Image, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Link } from "expo-router";
import { useAuth, API_BASE_URL } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";
import { trustLabel, trustTier } from "../lib/trust";
import { ScrollTopButton, useScrollToTop } from "../components/ScrollToTop";

type MyTool = { id: string; title: string; category: string; listingType: string; isActive: boolean; availability?: string; createdAt?: string };
type IncomingBooking = { id: string; status: string; borrowDays?: number; intendedUse?: string; returnDueAt?: string; agreementSnapshot?: string | null; tool?: { title: string }; borrower?: { name: string; trustScore?: number; provenReports?: number } };

export default function AccountScreen() {
  const { auth, login, register, logout, refreshMe, authFetch } = useAuth();
  const top = useScrollToTop();
  const [mode, setMode] = useState<"login" | "register">("register");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [area, setArea] = useState("");
  const [bio, setBio] = useState("");
  const [editName, setEditName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [myTools, setMyTools] = useState<MyTool[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [incoming, setIncoming] = useState<IncomingBooking[]>([]);
  const [openTerms, setOpenTerms] = useState<string | null>(null);

  async function loadMine() {
    if (!auth) return;
    const res = await authFetch("/tools/mine");
    const data = (await res.json()) as { tools?: MyTool[] };
    setMyTools(data.tools ?? []);
  }

  async function loadIncoming() {
    if (!auth) return;
    const res = await authFetch("/bookings/incoming");
    const data = (await res.json()) as { bookings?: IncomingBooking[] };
    setIncoming(data.bookings ?? []);
  }

  useEffect(() => { void loadMine(); void loadIncoming(); }, [auth?.user?.id]);

  async function removeTool(id: string) {
    setBusy(true);
    try {
      const res = await authFetch(`/tools/${id}`, { method: "DELETE" });
      if (res.ok) await loadMine();
      else Alert.alert("Remove listing", "Could not remove listing.");
    } finally { setBusy(false); }
  }

  async function submit() {
    setError(null);
    setBusy(true);
    try {
      if (mode === "register") {
        await register({ name, password, area: area.trim() || undefined });
        Alert.alert("Account created", "Welcome to HiramBayan!");
      } else {
        await login(name, password);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function pickAvatar() {
    if (!auth) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert("Permission needed", "Please allow photo access."); return; }
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.5, base64: true, allowsEditing: true, aspect: [1, 1] });
    if (picked.canceled || !picked.assets[0]?.base64) return;
    setBusy(true);
    try {
      const asset = picked.assets[0];
      const dataUrl = `data:${asset.mimeType ?? "image/jpeg"};base64,${asset.base64}`;
      const up = await authFetch("/uploads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ dataUrl }) });
      const upData = (await up.json()) as { url?: string; error?: { message?: string } };
      if (!up.ok || !upData.url) throw new Error(upData.error?.message ?? "Upload failed");
      const avatarUrl = upData.url; // store relative path; resolve at render time
      const res = await authFetch("/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ avatarUrl }) });
      if (!res.ok) throw new Error("Could not save profile photo.");
      await refreshMe();
    } catch (e) {
      Alert.alert("Photo upload", e instanceof Error ? e.message : "Failed.");
    } finally { setBusy(false); }
  }

  async function saveProfile() {
    if (!auth) return;
    setBusy(true);
    try {
      const res = await authFetch("/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: editName.trim() || undefined, area: area.trim() || undefined, bio: bio.trim() || undefined }) });
      const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) throw new Error(data.error?.message ?? "Could not save profile.");
      await refreshMe();
      setEditing(false);
    } catch (e) {
      Alert.alert("Profile", e instanceof Error ? e.message : "Failed.");
    } finally { setBusy(false); }
  }

  if (auth) {
    const initials = auth.user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView ref={top.ref} onScroll={top.onScroll} scrollEventThrottle={16} contentContainerStyle={styles.container}>
          <View style={styles.profileHero}>
            <View style={styles.profileTop}>
              <HoverPressable onPress={() => void pickAvatar()} style={styles.avatarWrap}>
                {auth.user.avatarUrl ? (
                  <Image source={{ uri: auth.user.avatarUrl.startsWith("http") ? auth.user.avatarUrl : `${API_BASE_URL}${auth.user.avatarUrl}` }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}><Text style={styles.avatarInitials}>{initials || "?"}</Text></View>
                )}
                <View style={styles.avatarBadge}><Text style={styles.avatarBadgeText}>{busy ? "..." : "Edit"}</Text></View>
              </HoverPressable>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.eyebrow}>Bayanihan profile</Text>
                <Text style={styles.profileName}>{auth.user.name}</Text>
                <Text style={styles.profileArea}>{auth.user.area || "Add your area"}</Text>
                {(auth.user as any).createdAt ? <Text style={styles.memberSince}>Member since {new Date((auth.user as any).createdAt).toLocaleDateString()}</Text> : null}
              </View>
            </View>
            <View style={styles.statRow}>
              <View style={styles.stat}>
                <Text style={[styles.statValue, { color: trustTier(auth.user.trustScore ?? 100).color }]}>{auth.user.trustScore ?? 100}</Text>
                <Text style={styles.statLabel}>Trust score</Text>
                {trustTier(auth.user.trustScore ?? 100).label ? <Text style={[styles.tierBadge, { color: trustTier(auth.user.trustScore ?? 100).color, backgroundColor: trustTier(auth.user.trustScore ?? 100).bg }]}>{trustTier(auth.user.trustScore ?? 100).label}</Text> : null}
              </View>
              <View style={styles.stat}><Text style={styles.statValue}>{auth.user.role === "ADMIN" ? "Admin" : "Kapitbahay"}</Text><Text style={styles.statLabel}>Badge</Text></View>
              <View style={styles.stat}><Text style={styles.statValue}>{myTools.filter((x)=>x.isActive).length}</Text><Text style={styles.statLabel}>Listings</Text></View>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.sectionTitle}>Profile</Text>
              <HoverPressable onPress={() => { setEditing((v) => !v); setArea(auth.user.area || ""); setBio(auth.user.bio || ""); setEditName(auth.user.name || ""); }}>
                <Text style={styles.linkText}>{editing ? "Cancel" : "Edit"}</Text>
              </HoverPressable>
            </View>
            {editing ? (
              <>
                <Text style={styles.label}>Alias / Nickname</Text>
                <TextInput style={styles.input} value={editName} onChangeText={setEditName} placeholder="e.g. Gabby" autoCapitalize="none" />
                <Text style={styles.label}>Area / City (broad only)</Text>
                <TextInput style={styles.input} value={area} onChangeText={setArea} placeholder="e.g. Quezon City (no exact address)" />
                <Text style={styles.label}>Bio</Text>
                <TextInput style={[styles.input, styles.multiline]} value={bio} onChangeText={setBio} placeholder="Short intro (optional)" multiline />
                <HoverPressable style={styles.button} onPress={() => void saveProfile()} disabled={busy}>
                  <Text style={styles.buttonText}>{busy ? "Saving..." : "Save profile"}</Text>
                </HoverPressable>
              </>
            ) : (
              <>
                <Text style={styles.muted}>Bio: {auth.user.bio || "No bio yet."}</Text>
                <Text style={styles.muted}>Tap your photo to add a profile picture.</Text>
              </>
            )}
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.sectionTitle}>My listings</Text>
              {myTools.some((x) => !x.isActive) ? (
                <HoverPressable onPress={() => setShowHistory((v) => !v)}><Text style={styles.linkText}>{showHistory ? "Hide history" : "History"}</Text></HoverPressable>
              ) : null}
            </View>
            {myTools.filter((x) => x.isActive).length === 0 ? <Text style={styles.muted}>No active listings.</Text> : myTools.filter((x) => x.isActive).map((t) => (
              <View key={t.id} style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{t.title}</Text>
                  <Text style={styles.muted}>{t.listingType} · {t.category} · {t.availability === "BORROWED" ? "Borrowed" : "Available"}</Text>
                </View>
                <HoverPressable style={styles.smallDanger} onPress={() => void removeTool(t.id)} disabled={busy}><Text style={styles.smallDangerText}>Remove</Text></HoverPressable>
              </View>
            ))}
            {showHistory && myTools.some((x) => !x.isActive) ? (
              <View style={{ marginTop: 8, gap: 6 }}>
                <Text style={styles.label}>History</Text>
                {myTools.filter((x) => !x.isActive).map((t) => (
                  <View key={t.id} style={styles.listRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listTitle}>{t.title}</Text>
                      <Text style={styles.muted}>{t.listingType} · {t.category} · Removed</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Who borrowed my items</Text>
            <Text style={styles.muted}>Only you can see this.</Text>
            {incoming.length === 0 ? <Text style={styles.muted}>No borrow requests yet.</Text> : incoming.map((b) => (
              <View key={b.id} style={styles.listRow}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.listTitle}>{b.tool?.title ?? "Item"}</Text>
                  <Text style={styles.muted}>
                    Borrower: {b.borrower?.name ?? "Unknown"}
                    {b.borrower?.trustScore != null ? " · Trust " : ""}
                    {b.borrower?.trustScore != null ? <Text style={{ color: trustTier(b.borrower.trustScore).color, fontWeight: "800" }}>{trustLabel(b.borrower.trustScore)}</Text> : null}
                  </Text>
                  {typeof b.borrower?.provenReports === "number" && b.borrower.provenReports > 0 ? <Text style={styles.warnText}>Proven reports: {b.borrower.provenReports} (resolved)</Text> : null}
                  {typeof b.borrower?.trustScore === "number" && b.borrower.trustScore < 70 ? <Text style={styles.warnText}>Low trust score - review carefully before approving.</Text> : null}
                  <Text style={styles.muted}>Status: {b.status}{b.returnDueAt ? ` · Due ${new Date(b.returnDueAt).toLocaleDateString()}` : ""}</Text>
                  {b.intendedUse ? <Text style={styles.muted}>Use: {b.intendedUse}</Text> : null}
                  {b.agreementSnapshot ? (
                    <HoverPressable onPress={() => setOpenTerms(openTerms === b.id ? null : b.id)}>
                      <Text style={styles.linkText}>{openTerms === b.id ? "Hide terms" : "View terms (Kasunduan)"}</Text>
                    </HoverPressable>
                  ) : null}
                  {openTerms === b.id && b.agreementSnapshot ? <Text style={styles.terms}>{b.agreementSnapshot}</Text> : null}
                </View>
              </View>
            ))}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Account</Text>
            <Text style={styles.muted}>Signed in with your full name and password.</Text>
            <View style={styles.actionRow}>
              <Link href="/settings" asChild><HoverPressable style={styles.secondaryBtn}><Text style={styles.secondaryBtnText}>Settings</Text></HoverPressable></Link>
              {auth.user.role === "ADMIN" ? (
                <Link href="/admin-reports" asChild><HoverPressable style={styles.secondaryBtn}><Text style={styles.secondaryBtnText}>Review reports</Text></HoverPressable></Link>
              ) : null}
              <HoverPressable style={[styles.secondaryBtn, styles.logoutBtn]} onPress={logout}><Text style={styles.secondaryBtnText}>Log out</Text></HoverPressable>
            </View>
          </View>
        </ScrollView>
        <ScrollTopButton visible={top.show} onPress={top.scrollToTop} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView ref={top.ref} onScroll={top.onScroll} scrollEventThrottle={16} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Easy & safe</Text>
          <Text style={styles.title}>{mode === "register" ? "Create your account" : "Welcome back"}</Text>
          <Text style={styles.subtitle}>Use an alias/nickname and a password.</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <HoverPressable onPress={() => setMode("register")} style={[styles.chip, mode === "register" && styles.chipActive]}>
              <Text style={[styles.chipText, mode === "register" && styles.chipTextActive]}>Create account</Text>
            </HoverPressable>
            <HoverPressable onPress={() => setMode("login")} style={[styles.chip, mode === "login" && styles.chipActive]}>
              <Text style={[styles.chipText, mode === "login" && styles.chipTextActive]}>Log in</Text>
            </HoverPressable>
          </View>

          <Text style={styles.label}>Alias / Nickname {mode === "register" ? "(required)" : ""}</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. KuyaBen, MaiMakati" autoCapitalize="none" />


          <Text style={styles.label}>Password (8+ characters)</Text>
          <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry />

          {mode === "register" && (
            <>
              <Text style={styles.label}>Area / City (optional, broad only)</Text>
              <TextInput style={styles.input} value={area} onChangeText={setArea} placeholder="e.g. Quezon City / Cebu (no exact address)" />
            </>
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <HoverPressable style={[styles.button, busy && styles.buttonDisabled]} onPress={() => void submit()} disabled={busy}>
            <Text style={styles.buttonText}>{busy ? "Please wait..." : mode === "register" ? "Create account" : "Log in"}</Text>
          </HoverPressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 22, padding: 22, gap: 8 },
  eyebrow: { color: "#F3D27A", fontWeight: "800", fontSize: 12, textTransform: "uppercase" },
  title: { color: "#FFF9EF", fontSize: 30, fontWeight: "900" },
  subtitle: { color: "#E6EFE8", fontSize: 14, lineHeight: 21 },
  profileHero: { backgroundColor: "#1E5B3F", borderRadius: 24, padding: 20, gap: 16, borderWidth: 1, borderColor: "#2A6A4C" },
  profileTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatarWrap: { width: 96, height: 96 },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: "#DCEFE3" },
  avatarFallback: { width: 96, height: 96, borderRadius: 48, backgroundColor: "#E7B24A", alignItems: "center", justifyContent: "center" },
  avatarInitials: { fontSize: 30, fontWeight: "900", color: "#2F2412" },
  avatarBadge: { position: "absolute", right: -2, bottom: -2, backgroundColor: "#FFF9EF", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  avatarBadgeText: { fontSize: 10, fontWeight: "800", color: "#1E5B3F" },
  profileName: { color: "#FFF9EF", fontSize: 24, fontWeight: "900" },
  profileArea: { color: "#DCEFE3", fontSize: 14 },
  memberSince: { color: "#CFE3D6", fontSize: 12 },
  statRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  stat: { backgroundColor: "rgba(255,249,239,0.10)", borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, alignItems: "center", minWidth: 92, flexGrow: 1, borderWidth: 1, borderColor: "rgba(255,249,239,0.08)" },
  statValue: { color: "#FFF9EF", fontSize: 20, fontWeight: "900" },
  statLabel: { color: "#DCEFE3", fontSize: 12, marginTop: 2 },
  tierBadge: { marginTop: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: "hidden", fontSize: 11, fontWeight: "800" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: "#2D241C" },
  row: { flexDirection: "row", gap: 8 },
  actionRow: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 6 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#E6D6B8" },
  chipActive: { backgroundColor: "#1E5B3F", borderColor: "#1E5B3F" },
  chipText: { color: "#5B3A1A", fontWeight: "700", fontSize: 13 },
  chipTextActive: { color: "#FFFDF7" },
  label: { fontSize: 13, fontWeight: "700", color: "#5B3A1A" },
  input: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFCF7", color: "#2D241C" },
  multiline: { minHeight: 72, textAlignVertical: "top" },
  hint: { fontSize: 12, color: "#7A6A5A" },
  error: { color: "#B33A2B", fontSize: 13 },
  muted: { fontSize: 14, color: "#5A4A3A", lineHeight: 20 },
  linkText: { color: "#1E5B3F", fontWeight: "800" },
  button: { backgroundColor: "#E7B24A", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 4 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#2F2412", fontWeight: "800", fontSize: 15 },
  secondaryBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: "#FFF1D6", minWidth: 110, alignItems: "center" },
  secondaryBtnText: { color: "#6A4A1E", fontWeight: "800" },
  logoutBtn: { backgroundColor: "#F7EEDC" },
  listRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: "#F0E6D2" },
  listTitle: { fontSize: 14, fontWeight: "800", color: "#2D241C" },
  smallDanger: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: "#FBEAE7" },
  smallDangerText: { color: "#B33A2B", fontWeight: "800", fontSize: 12 },
  terms: { fontSize: 12, lineHeight: 18, color: "#5A4A3A", backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#ECDDC2", borderRadius: 10, padding: 10, marginTop: 4 },
  warnText: { fontSize: 12, lineHeight: 18, color: "#A14A1A", fontWeight: "700" },
});
