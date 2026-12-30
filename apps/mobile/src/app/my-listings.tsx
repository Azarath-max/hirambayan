import { useCallback, useState } from "react";
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useAuth } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";
import { ScrollTopButton, useScrollToTop } from "../components/ScrollToTop";
import { readSavedLang, type Lang } from "../lib/lang";

type MyTool = { id: string; title: string; category: string; listingType: string; isActive: boolean; availability?: string; createdAt?: string };

const COPY: Record<Lang, {
  eyebrow: string; title: string; subtitle: string; noActive: string; active: string; history: string; hideHistory: string;
  borrowed: string; available: string; removed: string; remove: string; removeTitle: string; removeError: string;
  signInBody: string; goAccount: string; loading: string;
}> = {
  taglish: {
    eyebrow: "Mga post mo", title: "My listings", subtitle: "I-manage ang active posts at history mo.",
    noActive: "Wala ka pang active listings.", active: "Active", history: "History", hideHistory: "Hide history",
    borrowed: "Hiram pa", available: "Available", removed: "Removed", remove: "Remove",
    removeTitle: "Remove listing", removeError: "Hindi ma-remove ang listing.",
    signInBody: "Mag-log in para makita ang listings mo.", goAccount: "Pumunta sa Account", loading: "Kinukuha...",
  },
  tagalog: {
    eyebrow: "Mga post mo", title: "My listings", subtitle: "I-manage ang active posts at history mo.",
    noActive: "Wala ka pang active listings.", active: "Active", history: "History", hideHistory: "Itago ang history",
    borrowed: "Nahiram pa", available: "Available", removed: "Removed", remove: "Remove",
    removeTitle: "Remove listing", removeError: "Hindi ma-remove ang listing.",
    signInBody: "Mag-log in para makita ang listings mo.", goAccount: "Pumunta sa Account", loading: "Kinukuha...",
  },
  bisaya: {
    eyebrow: "Imong mga post", title: "Akong listings", subtitle: "I-manage ang imong active posts ug history.",
    noActive: "Wala pa ka active listings.", active: "Active", history: "History", hideHistory: "Tagoa ang history",
    borrowed: "Gihulam pa", available: "Available", removed: "Removed", remove: "Remove",
    removeTitle: "Remove listing", removeError: "Dili ma-remove ang listing.",
    signInBody: "Mag-log in para makita ang imong listings.", goAccount: "Adto sa Account", loading: "Gikuha...",
  },
  ilocano: {
    eyebrow: "Dagiti post mo", title: "Dagiti listing ko", subtitle: "I-manage dagiti active posts ken history mo.",
    noActive: "Awan pay active listings mo.", active: "Active", history: "History", hideHistory: "Ilekket ti history",
    borrowed: "Nabubulod pay", available: "Available", removed: "Removed", remove: "Remove",
    removeTitle: "Remove listing", removeError: "Saan a ma-remove ti listing.",
    signInBody: "Mag-log in tapno makita dagiti listing mo.", goAccount: "Mapan iti Account", loading: "Agkalkarga...",
  },
  english: {
    eyebrow: "Your posts", title: "My listings", subtitle: "Manage your active posts and history.",
    noActive: "You have no active listings yet.", active: "Active", history: "History", hideHistory: "Hide history",
    borrowed: "Borrowed", available: "Available", removed: "Removed", remove: "Remove",
    removeTitle: "Remove listing", removeError: "Could not remove listing.",
    signInBody: "Log in to see your listings.", goAccount: "Go to Account", loading: "Loading...",
  },
};

export default function MyListingsScreen() {
  const { auth, authFetch } = useAuth();
  const router = useRouter();
  const { ref: scrollRef, show: showTop, onScroll: onScrollTop, scrollToTop } = useScrollToTop();
  const [lang, setLang] = useState<Lang>(() => readSavedLang());
  const [tools, setTools] = useState<MyTool[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const t = COPY[lang];

  const load = useCallback(async () => {
    if (!auth) { setTools([]); setLoading(false); return; }
    setLoading(true);
    try {
      const res = await authFetch("/tools/mine");
      const data = (await res.json()) as { tools?: MyTool[] };
      setTools(data.tools ?? []);
    } catch {
      setTools([]);
    } finally {
      setLoading(false);
    }
  }, [auth, authFetch]);

  useFocusEffect(useCallback(() => {
    setLang(readSavedLang());
    void load();
  }, [load]));

  async function removeTool(id: string) {
    setBusyId(id);
    try {
      const res = await authFetch(`/tools/${id}`, { method: "DELETE" });
      if (res.ok) await load();
      else Alert.alert(t.removeTitle, t.removeError);
    } finally {
      setBusyId(null);
    }
  }

  const active = tools.filter((x) => x.isActive);
  const history = tools.filter((x) => !x.isActive);

  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen options={{ title: t.title }} />
      <ScrollView ref={scrollRef} onScroll={onScrollTop} scrollEventThrottle={16} contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{t.eyebrow}</Text>
          <Text style={styles.heroTitle}>{t.title}</Text>
          <Text style={styles.heroSub}>{t.subtitle}</Text>
        </View>

        {!auth ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.title}</Text>
            <Text style={styles.muted}>{t.signInBody}</Text>
            <HoverPressable style={styles.btn} onPress={() => router.push("/account")}>
              <Text style={styles.btnText}>{t.goAccount}</Text>
            </HoverPressable>
          </View>
        ) : (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.sectionTitle}>{t.active}</Text>
              {history.length > 0 ? (
                <HoverPressable onPress={() => setShowHistory((v) => !v)}>
                  <Text style={styles.linkText}>{showHistory ? t.hideHistory : t.history}</Text>
                </HoverPressable>
              ) : null}
            </View>
            {loading ? <Text style={styles.muted}>{t.loading}</Text> : active.length === 0 ? <Text style={styles.muted}>{t.noActive}</Text> : active.map((tool) => (
              <View key={tool.id} style={styles.listRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.listTitle}>{tool.title}</Text>
                  <Text style={styles.muted}>{tool.listingType} · {tool.category} · {tool.availability === "BORROWED" ? t.borrowed : t.available}</Text>
                </View>
                <HoverPressable style={styles.smallDanger} onPress={() => void removeTool(tool.id)} disabled={busyId === tool.id}>
                  <Text style={styles.smallDangerText}>{t.remove}</Text>
                </HoverPressable>
              </View>
            ))}
            {showHistory && history.length > 0 ? (
              <View style={{ marginTop: 8, gap: 6 }}>
                <Text style={styles.label}>{t.history}</Text>
                {history.map((tool) => (
                  <View key={tool.id} style={styles.listRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listTitle}>{tool.title}</Text>
                      <Text style={styles.muted}>{tool.listingType} · {tool.category} · {t.removed}</Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        )}
      </ScrollView>
      <ScrollTopButton visible={showTop} onPress={scrollToTop} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 22, padding: 22, gap: 8, borderWidth: 1, borderColor: "#2A6A4C" },
  eyebrow: { color: "#F9D77E", fontWeight: "800", fontSize: 12, textTransform: "uppercase" },
  heroTitle: { color: "#FFFDF7", fontSize: 30, fontWeight: "900" },
  heroSub: { color: "#EAF4EC", fontSize: 14, lineHeight: 21 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: "#2D241C" },
  label: { fontSize: 13, fontWeight: "700", color: "#5B3A1A" },
  muted: { fontSize: 14, color: "#5A4A3A", lineHeight: 20 },
  linkText: { color: "#1E5B3F", fontWeight: "800" },
  listRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: "#F0E6D2" },
  listTitle: { fontSize: 14, fontWeight: "800", color: "#2D241C" },
  smallDanger: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: "#FBEAE7" },
  smallDangerText: { color: "#B33A2B", fontWeight: "800", fontSize: 12 },
  btn: { backgroundColor: "#F2B94B", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 6 },
  btnText: { color: "#3D2A10", fontWeight: "800" },
});
