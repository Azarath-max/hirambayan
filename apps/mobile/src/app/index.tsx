import { useEffect, useState } from "react";
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link } from "expo-router";
import Constants from "expo-constants";
import { useAuth } from "../lib/auth";

const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ||
  (Constants.expoConfig?.extra?.apiBaseUrl as string | undefined) ||
  "http://localhost:4000";

type HealthState = { ok: boolean; service?: string } | { error: true } | null;
type Lang = "taglish" | "bisaya" | "tagalog" | "english";
type ToolItem = { id: string; title: string; category: string; listingType?: string; description: string; imageUrl?: string | null };

const LANG_LABELS: Record<Lang, string> = { taglish: "Taglish", bisaya: "Bisaya", tagalog: "Tagalog", english: "English" };

const CATEGORIES = [
  { key: "plumbing", label: "Plumbing" },
  { key: "electrical", label: "Electrical" },
  { key: "cleaning", label: "Cleaning" },
  { key: "gardening", label: "Gardening" },
  { key: "carpentry", label: "Carpentry" },
  { key: "painting", label: "Painting" },
  { key: "automotive", label: "Automotive" },
  { key: "cooking", label: "Cooking" },
  { key: "events", label: "Events" },
  { key: "electronics", label: "Electronics" },
  { key: "other", label: "Other" },
];

const COPY: Record<Lang, {
  eyebrow: string; tagline: string; subtitle: string; browse: string; browseHint: string;
  all: string; noTools: string; borrowCta: string; postCta: string; apiStatus: string; checking: string;
  apiError: string; connected: string; retry: string; langLabel: string; agreement: string; agreementText: string;
}> = {
  taglish: {
    eyebrow: "Para sa bawat komunidad",
    tagline: "Hiram ng gamit, tulong sa kapitbahay.",
    subtitle: "Share tools anywhere in your community — borrow, lend, or post what you need. May photo, malinaw na usapan, at agreement.",
    browse: "Hanap by gamit",
    browseHint: "Piliin ang usage para lumabas ang tamang tools (hal. Plumbing).",
    all: "Lahat", noTools: "Wala pang item sa category na 'to.", borrowCta: "Gawa ng Hiram Request", postCta: "Post item (Pahiram/Kailangan)",
    apiStatus: "API status", checking: "Checking...", apiError: "Hindi pa maabot ang API", connected: "Connected", retry: "I-check ulit", langLabel: "Piliin ang wika",
    agreement: "May kasunduan", agreementText: "Bawat hiram may one-tap agreement + return due date para klaro at fair.",
  },
  tagalog: {
    eyebrow: "Para sa bawat komunidad",
    tagline: "Hiram ng gamit, tulong sa kapwa.",
    subtitle: "Magbahagi ng kagamitan saan mang komunidad — humiram, magpahiram, o mag-post ng kailangan. May larawan, malinaw na usapan, at kasunduan.",
    browse: "Hanap ayon sa gamit",
    browseHint: "Pumili ng gamit para lumabas ang tamang mga kagamitan (hal. Plumbing).",
    all: "Lahat", noTools: "Wala pang item sa kategoryang ito.", borrowCta: "Gumawa ng Hiling na Hiramin", postCta: "Mag-post ng item (Pahiram/Kailangan)",
    apiStatus: "Katayuan ng API", checking: "Sinusuri...", apiError: "Hindi pa maabot ang API", connected: "Nakakonekta", retry: "Suriin muli", langLabel: "Pumili ng wika",
    agreement: "May kasunduan", agreementText: "Bawat hiram ay may one-tap na kasunduan at takdang petsa ng pagsasauli.",
  },
  bisaya: {
    eyebrow: "Para sa matag komunidad",
    tagline: "Hiram og gamit, tabang sa silingan.",
    subtitle: "Pag-ambit og gamit bisan asa sa imong komunidad — manghulam, magpahulam, o mag-post sa imong gikinahanglan. Naay litrato, klaro nga sabot, ug kasabutan.",
    browse: "Pangita base sa gamit",
    browseHint: "Pilia ang gamit para mogawas ang saktong tools (pananglitan Plumbing).",
    all: "Tanan", noTools: "Wala pay item ani nga kategorya.", borrowCta: "Himo og Hiram Request", postCta: "Post og item (Pahulam/Kailangan)",
    apiStatus: "Kahimtang sa API", checking: "Gisusi...", apiError: "Dili pa maabot ang API", connected: "Konektado", retry: "Susiha balik", langLabel: "Pilia ang pinulongan",
    agreement: "Naay kasabutan", agreementText: "Matag hiram naay one-tap agreement ug return due date para klaro ug patas.",
  },
  english: {
    eyebrow: "For every community",
    tagline: "Borrow tools, help your neighbor.",
    subtitle: "Share tools in any community — borrow, lend, or post what you need. With photos, clear terms, and an agreement.",
    browse: "Browse by use",
    browseHint: "Pick a use to see matching tools (e.g. Plumbing).",
    all: "All", noTools: "No items in this category yet.", borrowCta: "Create Borrow Request", postCta: "Post item (Lend/Need)",
    apiStatus: "API status", checking: "Checking...", apiError: "API is not reachable yet", connected: "Connected", retry: "Check again", langLabel: "Choose language",
    agreement: "Built-in agreement", agreementText: "Every borrow has a one-tap agreement and return due date for clarity and fairness.",
  },
};

export default function HomeScreen() {
  const { auth } = useAuth();
  const [health, setHealth] = useState<HealthState>(null);
  const [lang, setLang] = useState<Lang>("taglish");
  const [category, setCategory] = useState<string>("all");
  const [tools, setTools] = useState<ToolItem[]>([]);
  const [loadingTools, setLoadingTools] = useState(false);
  const t = COPY[lang];

  async function checkHealth() {
    try {
      const res = await fetch(`${API_BASE_URL}/health`);
      const data = (await res.json()) as { ok: boolean; service?: string };
      setHealth(data);
    } catch {
      setHealth({ error: true });
    }
  }

  async function loadTools(selected: string) {
    setLoadingTools(true);
    try {
      const url = selected === "all" ? `${API_BASE_URL}/tools` : `${API_BASE_URL}/tools?category=${encodeURIComponent(selected)}`;
      const res = await fetch(url);
      const data = (await res.json()) as { tools?: ToolItem[] };
      setTools(data.tools ?? []);
    } catch {
      setTools([]);
    } finally {
      setLoadingTools(false);
    }
  }

  useEffect(() => { void checkHealth(); }, []);
  useEffect(() => { void loadTools(category); }, [category]);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{t.eyebrow}</Text>
          <Text style={styles.title}>HiramBayan</Text>
          <Text style={styles.tagline}>{t.tagline}</Text>
          <Text style={styles.subtitle}>{t.subtitle}</Text>
          {auth ? <Text style={styles.signedIn}>Signed in as {auth.user.name} · Trust {auth.user.trustScore ?? 100}</Text> : <Text style={styles.signedIn}>Not signed in — create an account for fast, safe hiraman.</Text>}
          <View style={styles.heroActions}>
            <Link href="/list-item" asChild><Pressable style={styles.heroButton}><Text style={styles.heroButtonText}>{t.postCta}</Text></Pressable></Link>
            <View style={styles.heroRow}>
              <Link href="/my-bookings" asChild><Pressable style={styles.heroButtonAlt}><Text style={styles.heroButtonAltText}>My Bookings</Text></Pressable></Link>
              <Link href="/account" asChild><Pressable style={styles.heroButtonAlt}><Text style={styles.heroButtonAltText}>Account</Text></Pressable></Link>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>{t.langLabel}</Text>
          <View style={styles.chipRow}>
            {(Object.keys(LANG_LABELS) as Lang[]).map((key) => (
              <Pressable key={key} onPress={() => setLang(key)} style={[styles.chip, key === lang && styles.chipActive]}>
                <Text style={[styles.chipText, key === lang && styles.chipTextActive]}>{LANG_LABELS[key]}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>{t.browse}</Text>
          <Text style={styles.muted}>{t.browseHint}</Text>
          <View style={styles.chipRow}>
            <Pressable onPress={() => setCategory("all")} style={[styles.chip, category === "all" && styles.chipActive]}>
              <Text style={[styles.chipText, category === "all" && styles.chipTextActive]}>{t.all}</Text>
            </Pressable>
            {CATEGORIES.map((c) => (
              <Pressable key={c.key} onPress={() => setCategory(c.key)} style={[styles.chip, category === c.key && styles.chipActive]}>
                <Text style={[styles.chipText, category === c.key && styles.chipTextActive]}>{c.label}</Text>
              </Pressable>
            ))}
          </View>
          <View style={{ gap: 8, marginTop: 4 }}>
            {loadingTools ? <Text style={styles.muted}>...</Text> : tools.length === 0 ? <Text style={styles.muted}>{t.noTools}</Text> : tools.map((item) => (
              <View key={item.id} style={styles.toolRow}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.toolTitle}>{item.title}</Text>
                  <Text style={styles.toolMeta}>{(item.listingType ?? "LEND") === "NEED" ? "Kailangan" : "Pahiram"} · {item.category}</Text>
                  <Text style={styles.toolDesc} numberOfLines={2}>{item.description}</Text>
                  {(item.listingType ?? "LEND") === "LEND" ? (
                    <Link href={{ pathname: "/borrow", params: { toolId: item.id } }} asChild>
                      <Pressable style={styles.borrowBtn}><Text style={styles.borrowBtnText}>Hiramin</Text></Pressable>
                    </Link>
                  ) : null}
                </View>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>{t.agreement}</Text>
          <Text style={styles.body}>{t.agreementText}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>{t.apiStatus}</Text>
          <Text style={styles.cardValue}>
            {health === null ? t.checking : "error" in health ? t.apiError : health.ok ? `${t.connected}: ${health.service ?? "API"}` : "Unexpected response"}
          </Text>
          <Text style={styles.muted}>Base URL: {API_BASE_URL}</Text>
          <Pressable style={styles.smallButton} onPress={() => void checkHealth()}><Text style={styles.smallButtonText}>{t.retry}</Text></Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#FFF8EE" },
  container: { padding: 24, gap: 16, paddingBottom: 40 },
  hero: { backgroundColor: "#1F6F4A", borderRadius: 24, padding: 24, gap: 10 },
  eyebrow: { fontSize: 12, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", color: "#F9D77E" },
  title: { fontSize: 40, lineHeight: 44, fontWeight: "900", color: "#FFFDF7" },
  tagline: { fontSize: 18, lineHeight: 26, fontWeight: "700", color: "#FBE7B2" },
  subtitle: { fontSize: 15, lineHeight: 23, color: "#EAF4EC" },
  signedIn: { fontSize: 12, color: "#DCEFE3", marginTop: 2 },
  heroActions: { gap: 10, marginTop: 6 },
  heroRow: { flexDirection: "row", gap: 10, flexWrap: "wrap" },
  heroButton: { alignSelf: "flex-start", backgroundColor: "#F2B94B", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  heroButtonText: { color: "#3D2A10", fontWeight: "800" },
  heroButtonAlt: { alignSelf: "flex-start", backgroundColor: "#EAF4EC", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  heroButtonAltText: { color: "#1F6F4A", fontWeight: "800" },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  cardLabel: { fontSize: 12, fontWeight: "800", textTransform: "uppercase", color: "#7A5A3A" },
  cardValue: { fontSize: 16, fontWeight: "700", color: "#2D241C" },
  muted: { fontSize: 12, color: "#7A6A5A", lineHeight: 18 },
  body: { fontSize: 14, color: "#5A4A3A", lineHeight: 21 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: "#FFF8EE", borderWidth: 1, borderColor: "#E6D6B8" },
  chipActive: { backgroundColor: "#1F6F4A", borderColor: "#1F6F4A" },
  chipText: { color: "#5B3A1A", fontWeight: "700", fontSize: 13 },
  chipTextActive: { color: "#FFFDF7" },
  toolRow: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: "#F0E6D2" },
  toolTitle: { fontSize: 15, fontWeight: "800", color: "#2D241C" },
  toolMeta: { fontSize: 12, color: "#1F6F4A", fontWeight: "700" },
  toolDesc: { fontSize: 13, color: "#5A4A3A", lineHeight: 19 },
  borrowBtn: { marginTop: 6, alignSelf: "flex-start", backgroundColor: "#F2B94B", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  borrowBtnText: { color: "#3D2A10", fontWeight: "800", fontSize: 12 },
  smallButton: { marginTop: 4, alignSelf: "flex-start", backgroundColor: "#F2B94B", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  smallButtonText: { color: "#3D2A10", fontWeight: "800" },
});
