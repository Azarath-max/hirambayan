import { useEffect, useState } from "react";
import { Alert, Image, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Link } from "expo-router";
import { useAuth, API_BASE_URL } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";
import { trustLabel, trustTier } from "../lib/trust";
import { TrustScoreText } from "../components/TrustScoreText";
import { ScrollTopButton, useScrollToTop } from "../components/ScrollToTop";
import { getPref, setPref } from "../lib/prefs";
import { CARD_COLORS, CUSTOM_GRADIENT_KEY, cardHeroStyle, hslToHex, prefsKey, resolveCardTheme } from "../lib/cardTheme";

type Lang = "taglish" | "bisaya" | "tagalog" | "english";
const LANG_KEY = "hirambayan_lang";

const COPY: Record<Lang, any> = {
  taglish: {
    eyebrow: "Bayanihan profile", edit: "Edit", close: "Close", addArea: "Add your area",
    personalize: "Personalize your card", cardColor: "Card color", profileDetails: "Profile details",
    save: "Save changes", myListings: "My listings", noActive: "No active listings.", hideHistory: "Hide history",
    whoBorrowed: "Who borrowed my items", easySafe: "Easy & safe", createTitle: "Create your account",
    useAlias: "Use an alias/nickname and a password.", createAccount: "Create account", login: "Log in",
    aliasReq: "Alias / Nickname (required)", pass: "Password (8+ characters)", areaOpt: "Area / City (optional, broad only)",
    wait: "Please wait...", permNeeded: "Permission needed", permMsg: "Please allow photo access.", acctCreated: "Account created", welcome: "Welcome to HiramBayan!",
  },
  tagalog: {
    eyebrow: "Profile ng Bayanihan", edit: "I-edit", close: "Isara", addArea: "Ilagay ang iyong lugar",
    personalize: "I-personalize ang card mo", cardColor: "Kulay ng card", profileDetails: "Detalye ng profile",
    save: "I-save ang mga pagbabago", myListings: "Mga listahan ko", noActive: "Walang aktibong listahan.", hideHistory: "Itago ang history",
    whoBorrowed: "Sino ang humiram ng gamit ko", easySafe: "Madali at ligtas", createTitle: "Gumawa ng account",
    useAlias: "Gumamit ng alias/palayaw at password.", createAccount: "Gumawa ng account", login: "Mag-log in",
    aliasReq: "Alias / Palayaw (kailangan)", pass: "Password (8+ karakter)", areaOpt: "Lugar / Lungsod (opsyonal, malawak lang)",
    wait: "Sandali lang...", permNeeded: "Kailangan ng pahintulot", permMsg: "Payagan ang access sa larawan.", acctCreated: "Nagawa ang account", welcome: "Maligayang pagdating sa HiramBayan!",
  },
  bisaya: {
    eyebrow: "Profile sa Bayanihan", edit: "Usba", close: "Sirado", addArea: "Ibutang ang imong lugar",
    personalize: "I-personalize ang imong card", cardColor: "Kulay sa card", profileDetails: "Detalye sa profile",
    save: "I-save ang mga kausaban", myListings: "Akong mga listahan", noActive: "Walay aktibong listahan.", hideHistory: "Tagoa ang history",
    whoBorrowed: "Kinsa ang nihulam sa akong gamit", easySafe: "Sayon ug luwas", createTitle: "Paghimo og account",
    useAlias: "Gamita ang alias/angga ug password.", createAccount: "Paghimo og account", login: "Log in",
    aliasReq: "Alias / Angga (kinahanglan)", pass: "Password (8+ karakter)", areaOpt: "Lugar / Syudad (opsyonal, lapad lang)",
    wait: "Huwat lang...", permNeeded: "Kinahanglan og permiso", permMsg: "Tugoti ang access sa litrato.", acctCreated: "Nahimo ang account", welcome: "Maayong pag-abot sa HiramBayan!",
  },
  english: {
    eyebrow: "Bayanihan profile", edit: "Edit", close: "Close", addArea: "Add your area",
    personalize: "Personalize your card", cardColor: "Card color", profileDetails: "Profile details",
    save: "Save changes", myListings: "My listings", noActive: "No active listings.", hideHistory: "Hide history",
    whoBorrowed: "Who borrowed my items", easySafe: "Easy & safe", createTitle: "Create your account",
    useAlias: "Use an alias/nickname and a password.", createAccount: "Create account", login: "Log in",
    aliasReq: "Alias / Nickname (required)", pass: "Password (8+ characters)", areaOpt: "Area / City (optional, broad only)",
    wait: "Please wait...", permNeeded: "Permission needed", permMsg: "Please allow photo access.", acctCreated: "Account created", welcome: "Welcome to HiramBayan!",
  },
};
function readSavedLang(): Lang {
  try { const v = (globalThis as any).localStorage?.getItem(LANG_KEY); if (v === "taglish" || v === "bisaya" || v === "tagalog" || v === "english") return v; } catch {}
  return "taglish";
}
type MyTool = { id: string; title: string; category: string; listingType: string; isActive: boolean; availability?: string; createdAt?: string };
type IncomingBooking = { id: string; status: string; borrowDays?: number; intendedUse?: string; returnDueAt?: string; agreementSnapshot?: string | null; tool?: { title: string }; borrower?: { name: string; trustScore?: number; provenReports?: number } };


type CardPrefs = { cardColor?: string; customFrom?: string; customTo?: string };
async function readPrefs(userId: string): Promise<CardPrefs> {
  try { const raw = await getPref(prefsKey(userId)); return raw ? JSON.parse(raw) : {}; } catch { return {}; }
}
async function writePrefs(userId: string, prefs: CardPrefs) {
  try { await setPref(prefsKey(userId), JSON.stringify(prefs)); } catch {}
}

export default function AccountScreen() {
  const { auth, login, register, logout, refreshMe, authFetch } = useAuth();
  const [lang, setLang] = useState<Lang>(() => readSavedLang());
  const t = COPY[lang];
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
  const [cardColor, setCardColor] = useState(CARD_COLORS[0].key);
  const [customFrom, setCustomFrom] = useState("#1E5B3F");
  const [customTo, setCustomTo] = useState("#C78A2A");
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState<string | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [showRecover, setShowRecover] = useState(false);
  const [recoverName, setRecoverName] = useState("");
  const [recoverCode, setRecoverCode] = useState("");
  const [recoverNewPassword, setRecoverNewPassword] = useState("");
  const [recoverMsg, setRecoverMsg] = useState<string | null>(null);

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
  useEffect(() => {
    if (!auth?.user?.id) return;
    void (async () => {
      const p = await readPrefs(auth.user.id);
      if (p.cardColor && (CARD_COLORS.some((c) => c.key === p.cardColor) || p.cardColor === CUSTOM_GRADIENT_KEY)) setCardColor(p.cardColor);
      if (typeof p.customFrom === "string" && /^#[0-9a-fA-F]{6}$/.test(p.customFrom)) setCustomFrom(p.customFrom);
      if (typeof p.customTo === "string" && /^#[0-9a-fA-F]{6}$/.test(p.customTo)) setCustomTo(p.customTo);
    })();
  }, [auth?.user?.id]);

  async function recoverAccount() {
    setRecoverMsg(null);
    setBusy(true);
    try {
      const res = await fetch(`${API_BASE_URL}/auth/recover`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: recoverName.trim(), recoveryCode: recoverCode.trim(), newPassword: recoverNewPassword }),
      });
      const data = (await res.json().catch(() => ({}))) as { recoveryCode?: string; error?: { message?: string } };
      if (!res.ok) throw new Error(data.error?.message ?? "Recovery failed.");
      setRecoverMsg(data.recoveryCode ? `Password updated. New recovery code (save it): ${data.recoveryCode}` : "Password updated.");
      setShowRecover(false);
      setPassword("");
      setRecoverName("");
      setRecoverCode("");
      setRecoverNewPassword("");
    } catch (e) {
      setRecoverMsg(e instanceof Error ? e.message : "Recovery failed.");
    } finally {
      setBusy(false);
    }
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
        if (!termsAccepted) {
          setError("Please accept the Terms and Privacy Policy to continue.");
          return;
        }
        const code = await register({ name, password, area: area.trim() || undefined, termsAccepted: true });
        if (code) setRecoveryCode(code);
        Alert.alert("Account created", code ? `Welcome to HiramBayan! Save your recovery code: ${code}` : "Welcome to HiramBayan!");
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
      const res = await authFetch("/auth/me", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: editName.trim() || undefined, area: area.trim(), bio: bio.trim() }) });
      const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) throw new Error(data.error?.message ?? "Could not save profile.");
      await writePrefs(auth.user.id, { cardColor, customFrom, customTo });
      await refreshMe();
      setEditing(false);
    } catch (e) {
      Alert.alert("Profile", e instanceof Error ? e.message : "Failed.");
    } finally { setBusy(false); }
  }

  if (auth) {
    const initials = auth.user.name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
    const theme = resolveCardTheme(cardColor, customFrom, customTo);
    const displayBadge = auth.user.role === "ADMIN" ? "Admin" : "Ka-Hiram";
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView ref={top.ref} onScroll={top.onScroll} scrollEventThrottle={16} contentContainerStyle={styles.container}>
          <View style={[styles.profileHero, cardHeroStyle(theme)]}>
            <View style={styles.heroHeader}>
              <Text style={styles.eyebrow}>{t.eyebrow}</Text>
              <HoverPressable onPress={() => { setEditing((v) => !v); setArea(auth.user.area || ""); setBio(auth.user.bio || ""); setEditName(auth.user.name || ""); }} style={styles.editTopBtn}>
                <Text style={styles.editTopBtnText}>{editing ? "Close" : "Edit"}</Text>
              </HoverPressable>
            </View>
            <View style={styles.profileTop}>
              <HoverPressable onPress={() => void pickAvatar()} style={styles.avatarWrap}>
                {auth.user.avatarUrl ? (
                  <Image source={{ uri: auth.user.avatarUrl.startsWith("http") ? auth.user.avatarUrl : `${API_BASE_URL}${auth.user.avatarUrl}` }} style={styles.avatar} />
                ) : (
                  <View style={styles.avatarFallback}><Text style={styles.avatarInitials}>{initials || "?"}</Text></View>
                )}
                <View style={styles.avatarBadge}><Text style={styles.avatarBadgeText}>{busy ? "..." : "Photo"}</Text></View>
              </HoverPressable>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.profileName}>{auth.user.name}</Text>
                <Text style={styles.profileArea}>{auth.user.area || "Add your area"}</Text>
                {(auth.user as any).createdAt ? <Text style={styles.memberSince}>Member since {new Date((auth.user as any).createdAt).toLocaleDateString()}</Text> : null}
                {auth.user.bio ? <Text style={styles.bioText} numberOfLines={2}>{auth.user.bio}</Text> : null}
              </View>
            </View>
            <View style={styles.statRow}>
              <View style={styles.stat}>
                <TrustScoreText score={auth.user.trustScore ?? 100} showLabel={false} style={styles.statValue} />
                <Text style={styles.statLabel}>Trust score</Text>
                {trustTier(auth.user.trustScore ?? 100).label ? <Text style={[styles.tierBadge, { color: trustTier(auth.user.trustScore ?? 100).color, backgroundColor: trustTier(auth.user.trustScore ?? 100).bg }]}>{trustTier(auth.user.trustScore ?? 100).label}</Text> : null}
              </View>
              <View style={styles.stat}><Text style={styles.statValue}>{displayBadge}</Text><Text style={styles.statLabel}>Badge</Text></View>
              <View style={styles.stat}><Text style={styles.statValue}>{myTools.filter((x)=>x.isActive).length}</Text><Text style={styles.statLabel}>Listings</Text></View>
            </View>

            {editing ? (
              <View style={styles.editPanel}>
                <Text style={styles.editSectionTitle}>{t.personalize}</Text>
                <Text style={styles.editLabel}>{t.cardColor}</Text>
                <View style={styles.colorRow}>
                  {CARD_COLORS.map((c) => (
                    <HoverPressable key={c.key} onPress={() => setCardColor(c.key)} style={[styles.colorSwatch, { backgroundColor: c.color }, cardColor === c.key && styles.colorSwatchActive]}>
                      {cardColor === c.key ? <Text style={styles.swatchCheck}>?</Text> : null}
                    </HoverPressable>
                  ))}
                  <HoverPressable key="custom_gradient" onPress={() => setCardColor(CUSTOM_GRADIENT_KEY)} style={[styles.colorSwatch, styles.rainbowSwatch, ({ backgroundImage: "linear-gradient(135deg, #ff4d4d, #ffd24d, #4dd07a, #4da6ff, #b44dff)" } as any), cardColor === CUSTOM_GRADIENT_KEY && styles.colorSwatchActive]}>
                    {cardColor === CUSTOM_GRADIENT_KEY ? <Text style={styles.swatchCheck}>?</Text> : <Text style={styles.swatchCheck}>+</Text>}
                  </HoverPressable>
                </View>
                {cardColor === CUSTOM_GRADIENT_KEY ? (
                  <View style={{ gap: 8, marginTop: 4 }}>
                    <Text style={styles.editLabel}>Pick gradient colors</Text>
                    <View style={styles.spectrumRow}>
                      {[0,20,40,60,90,120,150,180,210,240,270,300,330,350].map((h) => {
                        const col = hslToHex(h, 68, 42);
                        return <HoverPressable key={`a-${h}`} onPress={() => setCustomFrom(col)} style={[styles.spectrumDot, { backgroundColor: col }, customFrom === col && styles.spectrumDotActive]} />;
                      })}
                    </View>
                    <View style={styles.spectrumRow}>
                      {[0,20,40,60,90,120,150,180,210,240,270,300,330,350].map((h) => {
                        const col = hslToHex(h, 62, 55);
                        return <HoverPressable key={`b-${h}`} onPress={() => setCustomTo(col)} style={[styles.spectrumDot, { backgroundColor: col }, customTo === col && styles.spectrumDotActive]} />;
                      })}
                    </View>
                    <View style={[styles.gradientPreview, ({ backgroundImage: `linear-gradient(135deg, ${customFrom}, ${customTo})`, backgroundColor: customFrom } as any)]}>
                      <Text style={styles.gradientPreviewText}>Preview</Text>
                    </View>
                  </View>
                ) : null}

                <Text style={styles.editSectionTitle}>{t.profileDetails}</Text>
                <Text style={styles.editLabel}>Alias / Nickname</Text>
                <TextInput style={styles.inputOnDark} value={editName} onChangeText={setEditName} placeholder="e.g. Gabby" placeholderTextColor="#B9CFC2" autoCapitalize="none" />
                <Text style={styles.editLabel}>Area / City (broad only)</Text>
                <TextInput style={styles.inputOnDark} value={area} onChangeText={setArea} placeholder="e.g. Quezon City (no exact address)" placeholderTextColor="#B9CFC2" />
                <Text style={styles.editLabel}>Bio</Text>
                <TextInput style={[styles.inputOnDark, styles.multiline]} value={bio} onChangeText={setBio} placeholder="Short intro (optional)" placeholderTextColor="#B9CFC2" multiline />
                <HoverPressable style={styles.saveBtn} onPress={() => void saveProfile()} disabled={busy}>
                  <Text style={styles.saveBtnText}>{busy ? "Saving..." : "Save changes"}</Text>
                </HoverPressable>
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.sectionTitle}>{t.myListings}</Text>
              {myTools.some((x) => !x.isActive) ? (
                <HoverPressable onPress={() => setShowHistory((v) => !v)}><Text style={styles.linkText}>{showHistory ? "Hide history" : "History"}</Text></HoverPressable>
              ) : null}
            </View>
            {myTools.filter((x) => x.isActive).length === 0 ? <Text style={styles.muted}>{t.noActive}</Text> : myTools.filter((x) => x.isActive).map((t) => (
              <View key={t.id} style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{t.title}</Text>
                  <Text style={styles.muted}>{t.listingType} • {t.category} • {t.availability === "BORROWED" ? "Borrowed" : "Available"}</Text>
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
                      <Text style={styles.muted}>{t.listingType} • {t.category} • Removed</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.whoBorrowed}</Text>
            <Text style={styles.muted}>Only you can see this.</Text>
            {incoming.length === 0 ? <Text style={styles.muted}>No borrow requests yet.</Text> : incoming.map((b) => (
              <View key={b.id} style={styles.listRow}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.listTitle}>{b.tool?.title ?? "Item"}</Text>
                  <Text style={styles.muted}>
                    Borrower: {b.borrower?.name ?? "Unknown"}
                    {b.borrower?.trustScore != null ? " · Trust " : ""}
                    {b.borrower?.trustScore != null ? <TrustScoreText score={b.borrower.trustScore} /> : null}
                  </Text>
                  {typeof b.borrower?.provenReports === "number" && b.borrower.provenReports > 0 ? <Text style={styles.warnText}>Proven reports: {b.borrower.provenReports} (resolved)</Text> : null}
                  {typeof b.borrower?.trustScore === "number" && b.borrower.trustScore < 70 ? <Text style={styles.warnText}>Low trust score - review carefully before approving.</Text> : null}
                  <Text style={styles.muted}>Status: {b.status}{b.returnDueAt ? ` • Due ${new Date(b.returnDueAt).toLocaleDateString()}` : ""}</Text>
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
            <Text style={styles.muted}>Signed in with your alias and password.</Text>
            <View style={styles.actionRow}>
              <Link href="/settings" asChild><HoverPressable style={styles.secondaryBtn}><Text style={styles.secondaryBtnText}>Settings</Text></HoverPressable></Link>
              {auth.user.role === "ADMIN" ? (
                <>
                  <Link href="/admin-reports" asChild><HoverPressable style={styles.secondaryBtn}><Text style={styles.secondaryBtnText}>Review reports</Text></HoverPressable></Link>
                  <Link href="/admin-users" asChild><HoverPressable style={styles.secondaryBtn}><Text style={styles.secondaryBtnText}>Manage users</Text></HoverPressable></Link>
                </>
              ) : null}
              <Pressable onPress={logout} style={(state: any) => [styles.secondaryBtn, styles.logoutBtn, { marginLeft: "auto" }, state?.hovered ? styles.logoutBtnHover : null, state?.pressed ? { opacity: 0.85 } : null]}>
                {({ hovered }: any) => <Text style={[styles.secondaryBtnText, hovered ? styles.logoutBtnTextHover : null]}>Log out</Text>}
              </Pressable>
            </View>
          </View>

          <View style={styles.dangerZone}>
            <Text style={styles.dangerZoneTitle}>Danger zone</Text>
            <Text style={styles.dangerZoneSub}>Deleting your account is permanent. It anonymizes your profile, hides your active listings, and signs you out.</Text>
            <HoverPressable style={styles.dangerBtn} onPress={() => setShowDelete((v) => !v)}><Text style={styles.dangerBtnText}>{showDelete ? "Cancel delete" : "Delete account"}</Text></HoverPressable>
            {showDelete ? (
              <View style={styles.deleteBox}>
                <Text style={styles.deleteTitle}>Confirm account deletion</Text>
                <Text style={styles.muted}>Enter your password to confirm.</Text>
                <TextInput style={styles.input} value={deletePassword} onChangeText={setDeletePassword} placeholder="Password" secureTextEntry />
                <HoverPressable style={styles.dangerBtnSolid} onPress={() => void deleteAccount()} disabled={busy}><Text style={styles.dangerBtnSolidText}>{busy ? "Please wait..." : "Delete my account"}</Text></HoverPressable>
              </View>
            ) : null}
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
          <Text style={styles.eyebrow}>{t.easySafe}</Text>
          <Text style={styles.title}>{mode === "register" ? "Create your account" : "Welcome back"}</Text>
          <Text style={styles.subtitle}>{t.useAlias}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <HoverPressable onPress={() => setMode("register")} style={[styles.chip, mode === "register" && styles.chipActive]}>
              <Text style={[styles.chipText, mode === "register" && styles.chipTextActive]}>{t.createAccount}</Text>
            </HoverPressable>
            <HoverPressable onPress={() => setMode("login")} style={[styles.chip, mode === "login" && styles.chipActive]}>
              <Text style={[styles.chipText, mode === "login" && styles.chipTextActive]}>{t.login}</Text>
            </HoverPressable>
          </View>

          <Text style={styles.label}>Alias / Nickname {mode === "register" ? "(required)" : ""}</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. KuyaBen, MaiMakati" autoCapitalize="none" />


          <Text style={styles.label}>{t.pass}</Text>
          <TextInput style={styles.input} value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry />

          {mode === "register" && (
            <>
              <Text style={styles.label}>{t.areaOpt}</Text>
              <TextInput style={styles.input} value={area} onChangeText={setArea} placeholder="e.g. Quezon City / Cebu (no exact address)" />
            </>
          )}

          {mode === "register" ? (
            <HoverPressable style={styles.termsRow} onPress={() => setTermsAccepted((v) => !v)}>
              <View style={[styles.checkbox, termsAccepted && styles.checkboxChecked]}><Text style={styles.checkboxMark}>{termsAccepted ? "✓" : ""}</Text></View>
              <Text style={styles.termsText}>I agree to the <Link href="/terms" asChild><Text style={styles.termsLink}>Terms</Text></Link> and <Link href="/privacy" asChild><Text style={styles.termsLink}>Privacy Policy</Text></Link>. I understand HiramBayan is a community tool-sharing platform and I am responsible for my own transactions.</Text>
            </HoverPressable>
          ) : null}

          {recoveryCode ? (
            <View style={styles.recoveryBox}>
              <Text style={styles.recoveryTitle}>Save your recovery code</Text>
              <Text style={styles.recoveryCode}>{recoveryCode}</Text>
              <Text style={styles.recoveryHint}>Keep this private. You’ll need it if you forget your password.</Text>
            </View>
          ) : null}

          {error ? <Text style={styles.error}>{error}</Text> : null}
          <HoverPressable style={[styles.button, busy && styles.buttonDisabled]} onPress={() => void submit()} disabled={busy}>
            <Text style={styles.buttonText}>{busy ? "Please wait..." : mode === "register" ? "Create account" : "Log in"}</Text>
          </HoverPressable>

          {mode === "login" ? (
            <View style={styles.recoverFrame}>
              <View style={{ gap: 2 }}>
                <Text style={styles.recoverTitle}>Forgot password?</Text>
                <Text style={styles.recoverSub}>Use your recovery code to set a new password.</Text>
              </View>
              <HoverPressable style={styles.recoverBtn} onPress={() => { if (!showRecover && !recoverName) setRecoverName(name); setShowRecover((v) => !v); }}>
                <Text style={styles.recoverBtnText}>{showRecover ? "Hide recovery form" : "Use recovery code"}</Text>
              </HoverPressable>
              {showRecover ? (
                <View style={styles.recoverForm}>
                  <Text style={styles.muted}>Enter your alias, recovery code, and a new password.</Text>
                  <TextInput style={styles.input} value={recoverName} onChangeText={setRecoverName} placeholder="Alias / Nickname" autoCapitalize="none" />
                  <TextInput style={styles.input} value={recoverCode} onChangeText={setRecoverCode} placeholder="Recovery code" autoCapitalize="characters" />
                  <TextInput style={styles.input} value={recoverNewPassword} onChangeText={setRecoverNewPassword} placeholder="New password (8+ characters)" secureTextEntry />
                  <HoverPressable style={styles.button} onPress={() => void recoverAccount()} disabled={busy}><Text style={styles.buttonText}>{busy ? "Please wait..." : "Reset password"}</Text></HoverPressable>
                </View>
              ) : null}
              {recoverMsg ? <Text style={styles.muted}>{recoverMsg}</Text> : null}
            </View>
          ) : null}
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
  heroHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  editTopBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999, backgroundColor: "rgba(255,249,239,0.16)", borderWidth: 1, borderColor: "rgba(255,249,239,0.22)" },
  editTopBtnText: { color: "#FFF9EF", fontWeight: "800", fontSize: 12 },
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
  bioText: { color: "#ECF5EE", fontSize: 12, lineHeight: 18, marginTop: 2 },
  statRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  stat: { backgroundColor: "rgba(255,249,239,0.10)", borderRadius: 14, paddingVertical: 10, paddingHorizontal: 14, alignItems: "center", minWidth: 92, flexGrow: 1, borderWidth: 1, borderColor: "rgba(255,249,239,0.08)" },
  statValue: { color: "#FFF9EF", fontSize: 20, fontWeight: "900" },
  statLabel: { color: "#DCEFE3", fontSize: 12, marginTop: 2 },
  tierBadge: { marginTop: 6, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, overflow: "hidden", fontSize: 11, fontWeight: "800" },
  editPanel: { gap: 10, marginTop: 4, paddingTop: 14, borderTopWidth: 1, borderTopColor: "rgba(255,249,239,0.18)" },
  editSectionTitle: { color: "#FFF9EF", fontSize: 15, fontWeight: "900" },
  editLabel: { color: "#EAF4EE", fontSize: 12, fontWeight: "700" },
  colorRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  colorSwatch: { width: 34, height: 34, borderRadius: 17, borderWidth: 2, borderColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" },
  colorSwatchActive: { borderColor: "#F3D27A", transform: [{ scale: 1.08 }] },
  swatchCheck: { color: "#FFF9EF", fontWeight: "900", fontSize: 14 },
  rainbowSwatch: { backgroundColor: "#6A5ACD" },
  spectrumRow: { flexDirection: "row", flexWrap: "nowrap", gap: 0, borderRadius: 8, overflow: "hidden" },
  spectrumDot: { flex: 1, minWidth: 18, height: 28, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)" },
  spectrumDotActive: { borderColor: "#FFF9EF", borderWidth: 2, transform: [{ scaleY: 1.12 }] },
  gradientPreview: { height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  gradientPreviewText: { color: "#FFF9EF", fontWeight: "800", fontSize: 12 },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  badgeChip: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: 999, backgroundColor: "rgba(255,249,239,0.10)", borderWidth: 1, borderColor: "rgba(255,249,239,0.18)" },
  badgeChipActive: { backgroundColor: "#F3D27A", borderColor: "#F3D27A" },
  badgeChipText: { color: "#F3F8F4", fontWeight: "700", fontSize: 12 },
  badgeChipTextActive: { color: "#3A2A10" },
  inputOnDark: { borderWidth: 1, borderColor: "rgba(255,249,239,0.28)", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "rgba(255,249,239,0.10)", color: "#FFF9EF" },
  saveBtn: { backgroundColor: "#E7B24A", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 4 },
  saveBtnText: { color: "#2F2412", fontWeight: "800", fontSize: 15 },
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
  termsRow: { flexDirection: "row", gap: 10, alignItems: "flex-start", marginTop: 8 },
  checkbox: { width: 22, height: 22, borderRadius: 6, borderWidth: 2, borderColor: "#1E5B3F", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFDF7" },
  checkboxChecked: { backgroundColor: "#1E5B3F" },
  checkboxMark: { color: "#FFFDF7", fontWeight: "900", fontSize: 12 },
  termsText: { flex: 1, fontSize: 12, color: "#5A4A3A", lineHeight: 18 },
  termsLink: { color: "#1E5B3F", fontWeight: "800", textDecorationLine: "underline" },
  recoveryBox: { backgroundColor: "#FFF1D6", borderRadius: 12, padding: 12, gap: 6, borderWidth: 1, borderColor: "#F0D9A8" },
  recoveryTitle: { fontSize: 13, fontWeight: "800", color: "#6A4A1E" },
  recoveryCode: { fontSize: 20, fontWeight: "900", color: "#2D241C", letterSpacing: 2 },
  recoveryHint: { fontSize: 12, color: "#6A5A45", lineHeight: 18 },
  recoverFrame: { backgroundColor: "#FFFCF7", borderRadius: 12, borderWidth: 1, borderColor: "#E6D6B8", padding: 12, gap: 10, marginTop: 6 },
  recoverTitle: { fontSize: 14, fontWeight: "800", color: "#2D241C" },
  recoverSub: { fontSize: 12, color: "#6A5A45", lineHeight: 18 },
  recoverBtn: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: "#1E5B3F", backgroundColor: "#F3F8F4", alignItems: "center" },
  recoverBtnText: { color: "#1E5B3F", fontWeight: "800", fontSize: 13 },
  recoverForm: { gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#EFE2CC" },
  dangerZone: { backgroundColor: "#FFFCF7", borderRadius: 16, borderWidth: 1, borderColor: "#F0D4D4", padding: 14, gap: 8 },
  dangerZoneTitle: { fontSize: 13, fontWeight: "800", color: "#8B2E2E", textTransform: "uppercase", letterSpacing: 0.6 },
  dangerZoneSub: { fontSize: 12, color: "#6A5A45", lineHeight: 18 },
  dangerBtn: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: "#E7C9C9", backgroundColor: "#FFF7F7", alignSelf: "flex-start" },
  dangerBtnText: { color: "#B33A2B", fontWeight: "800", fontSize: 12 },
  dangerBtnSolid: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, backgroundColor: "#D9534F", alignItems: "center" },
  dangerBtnSolidText: { color: "#FFF9EF", fontWeight: "800" },
  deleteBox: { backgroundColor: "#FFF7F7", borderWidth: 1, borderColor: "#F0D4D4", borderRadius: 12, padding: 12, gap: 8 },
  deleteTitle: { fontSize: 14, fontWeight: "800", color: "#8B2E2E" },
  muted: { fontSize: 14, color: "#5A4A3A", lineHeight: 20 },
  linkText: { color: "#1E5B3F", fontWeight: "800" },
  button: { backgroundColor: "#E7B24A", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 4 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#2F2412", fontWeight: "800", fontSize: 15 },
  secondaryBtn: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: "#FFF1D6", minWidth: 110, alignItems: "center" },
  secondaryBtnText: { color: "#6A4A1E", fontWeight: "800" },
  logoutBtn: { backgroundColor: "#F7EEDC", borderWidth: 1, borderColor: "#E6D6B8" },
  logoutBtnHover: { backgroundColor: "#D9534F", borderColor: "#D9534F" },
  logoutBtnTextHover: { color: "#FFF9EF" },
  listRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: "#F0E6D2" },
  listTitle: { fontSize: 14, fontWeight: "800", color: "#2D241C" },
  smallDanger: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: "#FBEAE7" },
  smallDangerText: { color: "#B33A2B", fontWeight: "800", fontSize: 12 },
  terms: { fontSize: 12, lineHeight: 18, color: "#5A4A3A", backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#ECDDC2", borderRadius: 10, padding: 10, marginTop: 4 },
  warnText: { fontSize: 12, lineHeight: 18, color: "#A14A1A", fontWeight: "700" },
});
