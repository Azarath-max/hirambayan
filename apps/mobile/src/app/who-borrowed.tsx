import { useCallback, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useAuth } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";
import { TrustScoreText } from "../components/TrustScoreText";
import { ScrollTopButton, useScrollToTop } from "../components/ScrollToTop";
import { readSavedLang, type Lang } from "../lib/lang";

type IncomingBooking = {
  id: string;
  status: string;
  borrowDays?: number;
  intendedUse?: string;
  handoffMethod?: string;
  deliveryPlan?: string | null;
  handoffNote?: string | null;
  returnDueAt?: string;
  agreementSnapshot?: string | null;
  tool?: { title: string };
  borrower?: { name: string; trustScore?: number; provenReports?: number };
};

type Copy = {
  eyebrow: string; title: string; subtitle: string; privacyNote: string; empty: string;
  item: string; borrower: string; unknown: string; status: string; due: string; use: string;
  handoff: string; plan: string; note: string; provenReports: string; lowTrust: string;
  viewTerms: string; hideTerms: string; manageBookings: string;
  signInBody: string; goAccount: string; loading: string;
  handoffLabels: Record<string, string>;
  deliveryPlanLabels: Record<string, string>;
};

const COPY: Record<Lang, Copy> = {
  taglish: {
    eyebrow: "Mga request sa items mo", title: "Who borrowed my items",
    subtitle: "Tingnan kung sino ang nag-request at nag-borrow ng items mo.",
    privacyNote: "Ikaw lang ang makakita nito. I-approve ang requests at i-manage ang handoffs sa My Bookings.",
    empty: "Wala pang borrow requests.", item: "Item", borrower: "Borrower", unknown: "Hindi alam",
    status: "Status", due: "Due", use: "Gagamitin para sa", handoff: "Handoff", plan: "Plan", note: "Note",
    provenReports: "Proven reports", lowTrust: "Mababa ang trust score — tingnan mabuti bago i-approve.",
    viewTerms: "View terms (Kasunduan)", hideTerms: "Hide terms", manageBookings: "I-manage sa My Bookings",
    signInBody: "Mag-log in para makita kung sino ang nag-request ng items mo.", goAccount: "Pumunta sa Account", loading: "Kinukuha...",
    handoffLabels: { MEETUP: "Meet up", PICKUP: "Pick up sa owner", DELIVERY: "Delivery" },
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower ang mag-book ng courier at magbabayad",
      OWNER_DELIVERY: "Owner ang mag-aayos ng delivery; usap sa fee",
      MEET_HALFWAY: "Meet halfway; sagot ng borrower ang pamasahe",
    },
  },
  tagalog: {
    eyebrow: "Mga request sa items mo", title: "Sino ang humiram ng items ko",
    subtitle: "Tingnan kung sino ang nag-request at humiram ng items mo.",
    privacyNote: "Ikaw lang ang makakita nito. I-approve ang requests at i-manage ang handoffs sa My Bookings.",
    empty: "Wala pang borrow requests.", item: "Item", borrower: "Borrower", unknown: "Hindi alam",
    status: "Status", due: "Due", use: "Gagamitin para sa", handoff: "Handoff", plan: "Plan", note: "Note",
    provenReports: "Proven reports", lowTrust: "Mababa ang trust score — tingnan mabuti bago mag-approve.",
    viewTerms: "View terms (Kasunduan)", hideTerms: "Hide terms", manageBookings: "I-manage sa My Bookings",
    signInBody: "Mag-log in para makita kung sino ang nag-request ng items mo.", goAccount: "Pumunta sa Account", loading: "Kinukuha...",
    handoffLabels: { MEETUP: "Meet up", PICKUP: "Pick up sa owner", DELIVERY: "Delivery" },
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower ang mag-book ng courier at siya ang magbabayad",
      OWNER_DELIVERY: "Owner ang mag-aayos ng delivery; mag-usap sa fee",
      MEET_HALFWAY: "Magkita sa gitna; sagot ng borrower ang pamasahe",
    },
  },
  bisaya: {
    eyebrow: "Mga request sa imong items", title: "Kinsa ang nag-hulam sa akong items",
    subtitle: "Tan-awa kinsa ang nag-request ug nag-hulam sa imong items.",
    privacyNote: "Ikaw ra ang makakita ani. I-approve ang requests ug i-manage ang handoffs sa My Bookings.",
    empty: "Wala pay borrow requests.", item: "Item", borrower: "Borrower", unknown: "Wala mailhi",
    status: "Status", due: "Due", use: "Gagamiton para sa", handoff: "Handoff", plan: "Plan", note: "Note",
    provenReports: "Proven reports", lowTrust: "Mubo ang trust score — tan-awa maayo bago mo approve.",
    viewTerms: "View terms (Kasunduan)", hideTerms: "Hide terms", manageBookings: "I-manage sa My Bookings",
    signInBody: "Mag-log in para makita kinsa ang nag-request sa imong items.", goAccount: "Adto sa Account", loading: "Gikuha...",
    handoffLabels: { MEETUP: "Meet up", PICKUP: "Pick up sa owner", DELIVERY: "Delivery" },
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower ang mag-book og courier ug siya ang mobayad",
      OWNER_DELIVERY: "Owner ang mo-arrange sa delivery; magsabot sa fee",
      MEET_HALFWAY: "Magkita sa tunga; ang borrower ang mobayad sa plete",
    },
  },
  ilocano: {
    eyebrow: "Dagiti request kadagiti item mo", title: "Sino ti nagbulod kadagiti item ko",
    subtitle: "Kitaen no sino ti nag-request ken nagbulod kadagiti item mo.",
    privacyNote: "Sika laeng ti makakita daytoy. I-approve dagiti request ken i-manage dagiti handoff iti My Bookings.",
    empty: "Awan pay borrow requests.", item: "Item", borrower: "Borrower", unknown: "Saan a ammo",
    status: "Status", due: "Due", use: "Usaren para iti", handoff: "Handoff", plan: "Plan", note: "Note",
    provenReports: "Proven reports", lowTrust: "Nababa ti trust score — kitaen a naimbag bago i-approve.",
    viewTerms: "View terms (Kasunduan)", hideTerms: "Hide terms", manageBookings: "I-manage iti My Bookings",
    signInBody: "Mag-log in tapno makita no sino ti nag-request kadagiti item mo.", goAccount: "Mapan iti Account", loading: "Agkalkarga...",
    handoffLabels: { MEETUP: "Agkita", PICKUP: "Pick up iti owner", DELIVERY: "Delivery" },
    deliveryPlanLabels: {
      BORROWER_COURIER: "Ti agbulod ti ag-book ti courier ken agbayad",
      OWNER_DELIVERY: "Ti owner ti mangasikaso ti delivery; agkasundua ti fee",
      MEET_HALFWAY: "Agkikita iti tengnga; ti agbulod ti agbayad ti plete",
    },
  },
  english: {
    eyebrow: "Requests on your items", title: "Who borrowed my items",
    subtitle: "See who requested and borrowed your items.",
    privacyNote: "Only you can see this. Approve requests and manage handoffs in My Bookings.",
    empty: "No borrow requests yet.", item: "Item", borrower: "Borrower", unknown: "Unknown",
    status: "Status", due: "Due", use: "Use", handoff: "Handoff", plan: "Plan", note: "Note",
    provenReports: "Proven reports", lowTrust: "Low trust score — review carefully before approving.",
    viewTerms: "View terms (Kasunduan)", hideTerms: "Hide terms", manageBookings: "Manage in My Bookings",
    signInBody: "Log in to see who requested your items.", goAccount: "Go to Account", loading: "Loading...",
    handoffLabels: { MEETUP: "Meet up", PICKUP: "Pick up at owner", DELIVERY: "Delivery" },
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower books courier and pays",
      OWNER_DELIVERY: "Owner arranges delivery; fee agreed",
      MEET_HALFWAY: "Meet halfway; borrower covers fare",
    },
  },
};

export default function WhoBorrowedScreen() {
  const { auth, authFetch } = useAuth();
  const router = useRouter();
  const { ref: scrollRef, show: showTop, onScroll: onScrollTop, scrollToTop } = useScrollToTop();
  const [lang, setLang] = useState<Lang>(() => readSavedLang());
  const [incoming, setIncoming] = useState<IncomingBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [openTerms, setOpenTerms] = useState<string | null>(null);
  const t = COPY[lang];

  const load = useCallback(async () => {
    if (!auth) { setIncoming([]); setLoading(false); return; }
    setLoading(true);
    try {
      const res = await authFetch("/bookings/incoming");
      const data = (await res.json()) as { bookings?: IncomingBooking[] };
      setIncoming(data.bookings ?? []);
    } catch {
      setIncoming([]);
    } finally {
      setLoading(false);
    }
  }, [auth, authFetch]);

  useFocusEffect(useCallback(() => {
    setLang(readSavedLang());
    void load();
  }, [load]));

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
            <Text style={styles.muted}>{t.privacyNote}</Text>
            {loading ? <Text style={styles.muted}>{t.loading}</Text> : incoming.length === 0 ? <Text style={styles.muted}>{t.empty}</Text> : incoming.map((b) => (
              <View key={b.id} style={styles.listRow}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.listTitle}>{b.tool?.title ?? t.item}</Text>
                  <Text style={styles.muted}>
                    {t.borrower}: {b.borrower?.name ?? t.unknown}
                    {b.borrower?.trustScore != null ? ` · Trust ` : ""}
                    {b.borrower?.trustScore != null ? <TrustScoreText score={b.borrower.trustScore} /> : null}
                  </Text>
                  {typeof b.borrower?.provenReports === "number" && b.borrower.provenReports > 0 ? <Text style={styles.warnText}>{t.provenReports}: {b.borrower.provenReports}</Text> : null}
                  {typeof b.borrower?.trustScore === "number" && b.borrower.trustScore < 70 ? <Text style={styles.warnText}>{t.lowTrust}</Text> : null}
                  <Text style={styles.muted}>{t.status}: {b.status}{b.returnDueAt ? ` · ${t.due} ${new Date(b.returnDueAt).toLocaleDateString()}` : ""}</Text>
                  {b.intendedUse ? <Text style={styles.muted}>{t.use}: {b.intendedUse}</Text> : null}
                  <Text style={styles.muted}>
                    {t.handoff}: {t.handoffLabels[b.handoffMethod ?? "MEETUP"] ?? b.handoffMethod ?? t.handoffLabels.MEETUP}
                    {b.handoffMethod === "DELIVERY" && b.deliveryPlan ? ` · ${t.plan}: ${t.deliveryPlanLabels[b.deliveryPlan] ?? b.deliveryPlan}` : ""}
                    {b.handoffNote ? ` · ${t.note}: ${b.handoffNote}` : ""}
                  </Text>
                  {b.agreementSnapshot ? (
                    <HoverPressable onPress={() => setOpenTerms(openTerms === b.id ? null : b.id)}>
                      <Text style={styles.linkText}>{openTerms === b.id ? t.hideTerms : t.viewTerms}</Text>
                    </HoverPressable>
                  ) : null}
                  {openTerms === b.id && b.agreementSnapshot ? <Text style={styles.terms}>{b.agreementSnapshot}</Text> : null}
                  <HoverPressable onPress={() => router.push("/my-bookings")}>
                    <Text style={styles.linkText}>{t.manageBookings}</Text>
                  </HoverPressable>
                </View>
              </View>
            ))}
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
  sectionTitle: { fontSize: 18, fontWeight: "800", color: "#2D241C" },
  muted: { fontSize: 14, color: "#5A4A3A", lineHeight: 20 },
  linkText: { color: "#1E5B3F", fontWeight: "800" },
  listRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderTopWidth: 1, borderTopColor: "#F0E6D2" },
  listTitle: { fontSize: 15, fontWeight: "800", color: "#2D241C" },
  warnText: { fontSize: 12, lineHeight: 18, color: "#A14A1A", fontWeight: "700" },
  terms: { fontSize: 12, lineHeight: 18, color: "#5A4A3A", backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#ECDDC2", borderRadius: 10, padding: 10, marginTop: 4 },
  btn: { backgroundColor: "#F2B94B", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 6 },
  btnText: { color: "#3D2A10", fontWeight: "800" },
});
