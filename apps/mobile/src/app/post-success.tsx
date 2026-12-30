import { useCallback, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { HoverPressable } from "../components/HoverPressable";

type Lang = "taglish" | "bisaya" | "tagalog" | "ilocano" | "english";
const LANG_KEY = "hirambayan_lang";

function readSavedLang(): Lang {
  try {
    const v = (globalThis as any).localStorage?.getItem(LANG_KEY);
    if (v === "taglish" || v === "bisaya" || v === "tagalog" || v === "ilocano" || v === "english") return v;
  } catch {}
  return "taglish";
}

function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

type Copy = {
  eyebrow: string;
  title: string;
  body: string;
  live: string;
  itemLabel: string;
  typeLabel: string;
  categoryLabel: string;
  idLabel: string;
  viewFeed: string;
  postAnother: string;
  missingTitle: string;
};

const COPY: Record<Lang, Copy> = {
  taglish: {
    eyebrow: "Matagumpay ang post",
    title: "Posted na ang item mo!",
    body: "Nasa home feed na ito at ready nang makita ng mga kapitbahay. Salamat sa pagbahagi!",
    live: "Live na sa feed",
    itemLabel: "Item",
    typeLabel: "Uri ng post",
    categoryLabel: "Kategorya",
    idLabel: "Listing ID",
    viewFeed: "View home feed",
    postAnother: "Post another item",
    missingTitle: "Your item",
  },
  tagalog: {
    eyebrow: "Matagumpay ang post",
    title: "Naipost na ang item mo!",
    body: "Nasa home feed na ito at puwede nang makita ng mga kapitbahay. Salamat sa pag-share!",
    live: "Live na sa feed",
    itemLabel: "Item",
    typeLabel: "Uri ng post",
    categoryLabel: "Category",
    idLabel: "Listing ID",
    viewFeed: "Tingnan ang home feed",
    postAnother: "Mag-post ng isa pa",
    missingTitle: "Ang item",
  },
  bisaya: {
    eyebrow: "Malampuson ang post",
    title: "Napost na ang imong item!",
    body: "Nasa home feed na kini ug puwede nang makita sa imong mga silingan. Salamat sa pag-share!",
    live: "Live na sa feed",
    itemLabel: "Item",
    typeLabel: "Uri sa post",
    categoryLabel: "Category",
    idLabel: "Listing ID",
    viewFeed: "Tan-awa ang home feed",
    postAnother: "Mag-post og laing item",
    missingTitle: "Imong item",
  },
  ilocano: {
    eyebrow: "Nagballigi ti post",
    title: "Naipost na ti item mo!",
    body: "Nasa home feed na daytoy ken ready a makita dagiti karruba. Salamat ti panag-share!",
    live: "Live iti feed",
    itemLabel: "Item",
    typeLabel: "Uri ti post",
    categoryLabel: "Category",
    idLabel: "Listing ID",
    viewFeed: "Kitaen ti home feed",
    postAnother: "Ag-post ti sabali nga item",
    missingTitle: "Ti item",
  },
  english: {
    eyebrow: "Post successful",
    title: "Your item is posted!",
    body: "It's now on the home feed and ready for your neighbors to see. Thanks for sharing!",
    live: "Live on the feed",
    itemLabel: "Item",
    typeLabel: "Post type",
    categoryLabel: "Category",
    idLabel: "Listing ID",
    viewFeed: "View home feed",
    postAnother: "Post another item",
    missingTitle: "Your item",
  },
};

const TYPE_LABELS: Record<Lang, Record<string, string>> = {
  taglish: { LEND: "Pahiram", NEED: "Kailangan", GIVE: "Libre" },
  tagalog: { LEND: "Pahiram", NEED: "Kailangan", GIVE: "Libre" },
  bisaya: { LEND: "Pahulam", NEED: "Kailangan", GIVE: "Libre" },
  ilocano: { LEND: "Pabulod", NEED: "Kailangan", GIVE: "Libre" },
  english: { LEND: "Lend", NEED: "Need", GIVE: "Give away" },
};

const CATEGORY_LABELS: Record<Lang, Record<string, string>> = {
  taglish: { plumbing: "Plumbing", electrical: "Electrical", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Iba pa" },
  tagalog: { plumbing: "Tubero", electrical: "Kuryente", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Iba pa" },
  bisaya: { plumbing: "Tubero", electrical: "Kuryente", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Uban pa" },
  ilocano: { plumbing: "Plumbing", electrical: "Kuryente", cleaning: "Linis", gardening: "Hardin", carpentry: "Karpintero", painting: "Pintura", automotive: "Auto", cooking: "Luto", events: "Events", electronics: "Electronics", other: "Sabali" },
  english: { plumbing: "Plumbing", electrical: "Electrical", cleaning: "Cleaning", gardening: "Gardening", carpentry: "Carpentry", painting: "Painting", automotive: "Automotive", cooking: "Cooking", events: "Events", electronics: "Electronics", other: "Other" },
};

export default function PostSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; title?: string; listingType?: string; category?: string }>();
  const [lang, setLang] = useState<Lang>(() => readSavedLang());

  useFocusEffect(useCallback(() => {
    setLang(readSavedLang());
  }, []));

  const t = COPY[lang];
  const title = param(params.title).trim() || t.missingTitle;
  const listingType = param(params.listingType).toUpperCase() || "LEND";
  const category = param(params.category).toLowerCase();
  const id = param(params.id);
  const typeLabel = TYPE_LABELS[lang][listingType] ?? listingType;
  const categoryLabel = CATEGORY_LABELS[lang][category] ?? category;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{t.eyebrow}</Text>
          <View style={styles.checkCircle}>
            <Text style={styles.check}>✓</Text>
          </View>
          <Text style={styles.title}>{t.title}</Text>
          <Text style={styles.subtitle}>{t.body}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.livePill}>
            <Text style={styles.livePillText}>{t.live}</Text>
          </View>
          <Text style={styles.itemLabel}>{t.itemLabel}</Text>
          <Text style={styles.itemTitle}>{title}</Text>
          <Text style={styles.meta}>{t.typeLabel}: {typeLabel}</Text>
          {categoryLabel ? <Text style={styles.meta}>{t.categoryLabel}: {categoryLabel}</Text> : null}
          {id ? (
            <View style={styles.idBox}>
              <Text style={styles.idLabel}>{t.idLabel}</Text>
              <Text style={styles.idValue} selectable>{id}</Text>
            </View>
          ) : null}
        </View>

        <HoverPressable
          style={styles.primaryButton}
          onPress={() => router.dismissTo("/")}
          accessibilityRole="button"
          accessibilityLabel={t.viewFeed}
        >
          <Text style={styles.primaryButtonText}>{t.viewFeed}</Text>
        </HoverPressable>
        <HoverPressable
          style={styles.secondaryButton}
          onPress={() => router.replace("/list-item")}
          accessibilityRole="button"
          accessibilityLabel={t.postAnother}
        >
          <Text style={styles.secondaryButtonText}>{t.postAnother}</Text>
        </HoverPressable>

        <Text style={styles.footer}>HiramBayan · Hiraman ng Bayan</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 16, paddingBottom: 40, flexGrow: 1 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 22, padding: 22, gap: 10, borderWidth: 1, borderColor: "#2A6A4C" },
  eyebrow: { color: "#F9D77E", fontWeight: "800", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.6 },
  checkCircle: { width: 54, height: 54, borderRadius: 27, backgroundColor: "#F3D27A", alignItems: "center", justifyContent: "center" },
  check: { color: "#1E5B3F", fontSize: 30, fontWeight: "900", lineHeight: 36 },
  title: { color: "#FFFDF7", fontSize: 30, lineHeight: 36, fontWeight: "900" },
  subtitle: { color: "#EAF4EC", fontSize: 14, lineHeight: 21 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 18, gap: 8, borderWidth: 1, borderColor: "#ECDDC2" },
  livePill: { alignSelf: "flex-start", backgroundColor: "#EAF4EC", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 4 },
  livePillText: { color: "#1E5B3F", fontWeight: "800", fontSize: 11 },
  itemLabel: { fontSize: 12, fontWeight: "800", color: "#7A5A3A", textTransform: "uppercase", letterSpacing: 0.5 },
  itemTitle: { fontSize: 22, lineHeight: 29, fontWeight: "900", color: "#2D241C" },
  meta: { fontSize: 13, fontWeight: "700", color: "#1E5B3F", lineHeight: 19 },
  idBox: { backgroundColor: "#FFF9EF", borderRadius: 10, padding: 12, gap: 4, borderWidth: 1, borderColor: "#F0E2C8", marginTop: 4 },
  idLabel: { fontSize: 11, fontWeight: "800", color: "#7A5A3A", textTransform: "uppercase", letterSpacing: 0.4 },
  idValue: { fontSize: 12, color: "#2D241C" },
  primaryButton: { backgroundColor: "#F2B94B", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12, alignItems: "center", marginTop: 4 },
  primaryButtonText: { color: "#3D2A10", fontWeight: "900", fontSize: 15 },
  secondaryButton: { paddingVertical: 13, paddingHorizontal: 16, borderRadius: 12, alignItems: "center", borderWidth: 1, borderColor: "#1E5B3F", backgroundColor: "#FFFFFF" },
  secondaryButtonText: { color: "#1E5B3F", fontWeight: "800", fontSize: 14 },
  footer: { textAlign: "center", color: "#8A7A63", fontSize: 12, marginTop: 6 },
});
