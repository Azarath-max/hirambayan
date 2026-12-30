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
  pendingHint: string;
  itemLabel: string;
  dueLabel: string;
  handoffLabel: string;
  planLabel: string;
  idLabel: string;
  viewBookings: string;
  backHome: string;
  missingItem: string;
};

const COPY: Record<Lang, Copy> = {
  taglish: {
    eyebrow: "Matagumpay na request",
    title: "Naipadala ang hiram request!",
    body: "Nasa PENDING status ito ngayon. Hintayin ang approval ng owner at i-track sa My Bookings.",
    pendingHint: "Hinihintay ang approval ng owner",
    itemLabel: "Item",
    dueLabel: "Return due date",
    handoffLabel: "Handoff",
    planLabel: "Delivery plan",
    idLabel: "Booking ID",
    viewBookings: "View my bookings",
    backHome: "Back to home",
    missingItem: "Your item",
  },
  tagalog: {
    eyebrow: "Matagumpay ang request",
    title: "Naipadala ang hiram request!",
    body: "PENDING pa ito ngayon. Hintayin ang approval ng owner at i-track sa My Bookings.",
    pendingHint: "Hinihintay ang approval ng owner",
    itemLabel: "Item",
    dueLabel: "Due date ng pagbabalik",
    handoffLabel: "Pag-abot",
    planLabel: "Delivery plan",
    idLabel: "Booking ID",
    viewBookings: "Tingnan ang bookings ko",
    backHome: "Bumalik sa home",
    missingItem: "Ang item",
  },
  bisaya: {
    eyebrow: "Malampuson ang request",
    title: "Napadala na ang hulam request!",
    body: "PENDING pa kini karon. Huwata ang approval sa owner ug i-track sa My Bookings.",
    pendingHint: "Gihuwat ang approval sa owner",
    itemLabel: "Item",
    dueLabel: "Due date sa pagbalik",
    handoffLabel: "Pag-abot",
    planLabel: "Delivery plan",
    idLabel: "Booking ID",
    viewBookings: "Tan-awa akong bookings",
    backHome: "Balik sa home",
    missingItem: "Imong item",
  },
  ilocano: {
    eyebrow: "Nagballigi ti request",
    title: "Naipatulod ti bulod request!",
    body: "PENDING ita ti status na. Urayem ti approval ti owner ken i-track iti My Bookings.",
    pendingHint: "Urayem ti approval ti owner",
    itemLabel: "Item",
    dueLabel: "Due date ti panagsubli",
    handoffLabel: "Handoff",
    planLabel: "Delivery plan",
    idLabel: "Booking ID",
    viewBookings: "Kitaen dagiti bookings ko",
    backHome: "Agsublim iti home",
    missingItem: "Ti item",
  },
  english: {
    eyebrow: "Request sent",
    title: "Borrow request sent!",
    body: "It's now PENDING. Wait for the owner's approval and track it in My Bookings.",
    pendingHint: "Waiting for owner approval",
    itemLabel: "Item",
    dueLabel: "Return due date",
    handoffLabel: "Handoff",
    planLabel: "Delivery plan",
    idLabel: "Booking ID",
    viewBookings: "View my bookings",
    backHome: "Back to home",
    missingItem: "Your item",
  },
};

export default function BorrowSuccessScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; status?: string; due?: string; item?: string; handoff?: string; deliveryPlan?: string }>();
  const [lang, setLang] = useState<Lang>(() => readSavedLang());

  useFocusEffect(useCallback(() => {
    setLang(readSavedLang());
  }, []));

  const t = COPY[lang];
  const id = param(params.id);
  const status = param(params.status).toUpperCase() || "PENDING";
  const due = param(params.due);
  const itemTitle = param(params.item).trim() || t.missingItem;
  const handoff = param(params.handoff);
  const deliveryPlan = param(params.deliveryPlan);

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
          <View style={styles.statusRow}>
            <View style={styles.statusPill}>
              <Text style={styles.statusPillText}>{status}</Text>
            </View>
            <Text style={styles.statusHint}>{t.pendingHint}</Text>
          </View>

          <Text style={styles.itemLabel}>{t.itemLabel}</Text>
          <Text style={styles.itemTitle}>{itemTitle}</Text>

          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>{t.dueLabel}</Text>
            <Text style={styles.detailValue}>{due || "-"}</Text>
          </View>
          {handoff ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{t.handoffLabel}</Text>
              <Text style={styles.detailValue}>{handoff}</Text>
            </View>
          ) : null}
          {deliveryPlan ? (
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>{t.planLabel}</Text>
              <Text style={styles.detailValue}>{deliveryPlan}</Text>
            </View>
          ) : null}
          {id ? (
            <View style={styles.idBox}>
              <Text style={styles.idLabel}>{t.idLabel}</Text>
              <Text style={styles.idValue} selectable>{id}</Text>
            </View>
          ) : null}
        </View>

        <HoverPressable
          style={styles.primaryButton}
          onPress={() => router.replace("/my-bookings")}
          accessibilityRole="button"
          accessibilityLabel={t.viewBookings}
        >
          <Text style={styles.primaryButtonText}>{t.viewBookings}</Text>
        </HoverPressable>
        <HoverPressable
          style={styles.secondaryButton}
          onPress={() => router.dismissTo("/")}
          accessibilityRole="button"
          accessibilityLabel={t.backHome}
        >
          <Text style={styles.secondaryButtonText}>{t.backHome}</Text>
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
  statusRow: { flexDirection: "row", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 4 },
  statusPill: { backgroundColor: "#FFF1D6", borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  statusPillText: { color: "#8A4B1A", fontWeight: "900", fontSize: 11, letterSpacing: 0.4 },
  statusHint: { color: "#6A5A45", fontSize: 12, lineHeight: 18, flexShrink: 1 },
  itemLabel: { fontSize: 12, fontWeight: "800", color: "#7A5A3A", textTransform: "uppercase", letterSpacing: 0.5 },
  itemTitle: { fontSize: 22, lineHeight: 29, fontWeight: "900", color: "#2D241C" },
  detailRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#F0E6D2" },
  detailLabel: { fontSize: 12, fontWeight: "700", color: "#7A5A3A" },
  detailValue: { fontSize: 13, fontWeight: "800", color: "#2D241C", flex: 1, textAlign: "right", lineHeight: 19 },
  idBox: { backgroundColor: "#FFF9EF", borderRadius: 10, padding: 12, gap: 4, borderWidth: 1, borderColor: "#F0E2C8", marginTop: 4 },
  idLabel: { fontSize: 11, fontWeight: "800", color: "#7A5A3A", textTransform: "uppercase", letterSpacing: 0.4 },
  idValue: { fontSize: 12, color: "#2D241C" },
  primaryButton: { backgroundColor: "#F2B94B", paddingVertical: 14, paddingHorizontal: 16, borderRadius: 12, alignItems: "center", marginTop: 4 },
  primaryButtonText: { color: "#3D2A10", fontWeight: "900", fontSize: 15 },
  secondaryButton: { paddingVertical: 13, paddingHorizontal: 16, borderRadius: 12, alignItems: "center", borderWidth: 1, borderColor: "#1E5B3F", backgroundColor: "#FFFFFF" },
  secondaryButtonText: { color: "#1E5B3F", fontWeight: "800", fontSize: 14 },
  footer: { textAlign: "center", color: "#8A7A63", fontSize: 12, marginTop: 6 },
});
