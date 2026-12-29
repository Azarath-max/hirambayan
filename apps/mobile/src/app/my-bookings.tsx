import { useCallback, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { useAuth } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";
import { TrustScoreText } from "../components/TrustScoreText";
import { ScrollTopButton, useScrollToTop } from "../components/ScrollToTop";

type Booking = {
  id: string; status: string; borrowDays: number; intendedUse: string; startDate: string; returnDueAt: string; trustPenalty?: number;
  handoffMethod?: string; deliveryPlan?: string | null; handoffNote?: string | null;
  tool: { id: string; title: string; category: string; ownerId?: string };
  borrowerId?: string;
  borrower?: { id: string; name: string; trustScore: number; provenReports?: number };
};

const HANDOFF_LABELS: Record<string, string> = {
  MEETUP: "Meet up",
  PICKUP: "Pick up at owner",
  DELIVERY: "Delivery",
};
function handoffText(method?: string | null): string {
  return HANDOFF_LABELS[method ?? "MEETUP"] ?? method ?? "Meet up";
}
const DELIVERY_PLAN_LABELS: Record<string, string> = {
  BORROWER_COURIER: "Borrower books courier and pays",
  OWNER_DELIVERY: "Owner arranges delivery; fee agreed",
  MEET_HALFWAY: "Meet halfway; borrower covers fare",
};
function handoffDetail(b: Booking): string {
  const plan = b.handoffMethod === "DELIVERY" && b.deliveryPlan ? DELIVERY_PLAN_LABELS[b.deliveryPlan] ?? b.deliveryPlan : null;
  return `Handoff: ${handoffText(b.handoffMethod)}${plan ? ` · Plan: ${plan}` : ""}${b.handoffNote ? ` · Note: ${b.handoffNote}` : ""}`;
}

const REASONS = [
  { value: "ITEM_RETURNED_BROKEN", label: "Item returned broken" },
  { value: "NO_RETURN", label: "No return / not returned" },
  { value: "DAMAGED_ITEM", label: "Damaged item" },
  { value: "MISUSE", label: "Misuse of item" },
  { value: "OTHER", label: "Other" },
] as const;
type ReasonValue = (typeof REASONS)[number]["value"];

export default function MyBookingsScreen() {
  const { auth, authFetch } = useAuth();
  const { ref: scrollRef, show: showTop, onScroll: onScrollTop, scrollToTop } = useScrollToTop();
  const [mine, setMine] = useState<Booking[]>([]);
  const [incoming, setIncoming] = useState<Booking[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [reportFor, setReportFor] = useState<string | null>(null);
  const [reason, setReason] = useState<ReasonValue>("ITEM_RETURNED_BROKEN");
  const [details, setDetails] = useState("");

  const load = useCallback(async () => {
    if (!auth) return;
    const [a, b] = await Promise.all([authFetch("/bookings/mine"), authFetch("/bookings/incoming")]);
    const da = (await a.json()) as { bookings?: Booking[] };
    const db = (await b.json()) as { bookings?: Booking[] };
    setMine(da.bookings ?? []);
    setIncoming(db.bookings ?? []);
  }, [auth, authFetch]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function act(id: string, action: "approve" | "decline" | "picked_up" | "returned" | "cancel") {
    setMsg(null); setBusyId(id);
    try {
      const path = action === "returned" ? `/bookings/${id}/return` : `/bookings/${id}/status`;
      const body = action === "returned" ? {} : { status: action === "approve" ? "APPROVED" : action === "decline" ? "DECLINED" : action === "picked_up" ? "PICKED_UP" : "CANCELLED" };
      const res = await authFetch(path, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = (await res.json()) as { error?: { message?: string }; violation?: { message?: string } };
      if (!res.ok) { setMsg(data.error?.message ?? "Action failed"); }
      else { setMsg(data.violation?.message ?? "Updated."); await load(); }
    } catch { setMsg("Network error."); } finally { setBusyId(null); }
  }

  async function submitReport() {
    if (!reportFor) return;
    setBusyId(reportFor);
    setMsg(null);
    try {
      const res = await authFetch("/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingId: reportFor, reason, details: details.trim() || undefined }),
      });
      const data = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) setMsg(data.error?.message ?? "Report failed.");
      else { setMsg("Report submitted. Thank you."); setReportFor(null); setDetails(""); setReason("ITEM_RETURNED_BROKEN"); }
    } catch { setMsg("Network error."); } finally { setBusyId(null); }
  }

  if (!auth) {
    return (
      <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}><Text style={styles.title}>My Bookings</Text><Text style={styles.muted}>Log in to see your hiram requests.</Text>
          <Link href="/account" asChild><HoverPressable style={styles.btn}><Text style={styles.btnText}>Go to Account</Text></HoverPressable></Link>
        </View>
      </ScrollView></SafeAreaView>
    );
  }

  const fmt = (d: string) => d.slice(0, 10);
  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView ref={scrollRef} onScroll={onScrollTop} scrollEventThrottle={16} contentContainerStyle={styles.container}>
        <View style={styles.hero}><Text style={styles.eyebrow}>Hiram status</Text><Text style={styles.heroTitle}>My Bookings</Text><Text style={styles.heroSub}>Track your requests and manage incoming hiram. Fast actions, clear status.</Text></View>
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}

        {reportFor ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Report issue</Text>
            <Text style={styles.muted}>Use this if an item was returned broken, not returned, or misused.</Text>
            <View style={styles.actions}>
              {REASONS.map((r) => (
                <HoverPressable key={r.value} onPress={() => setReason(r.value)} style={[styles.smallBtnAlt, reason === r.value && styles.smallBtnActive]}>
                  <Text style={[styles.smallBtnAltText, reason === r.value && styles.smallBtnTextActive]}>{r.label}</Text>
                </HoverPressable>
              ))}
            </View>
            <TextInput style={styles.input} value={details} onChangeText={setDetails} placeholder="Details (optional)" multiline />
            <View style={styles.actions}>
              <HoverPressable style={styles.smallBtn} onPress={() => void submitReport()} disabled={busyId === reportFor}><Text style={styles.smallBtnText}>Submit report</Text></HoverPressable>
              <HoverPressable style={styles.smallBtnAlt} onPress={() => { setReportFor(null); setDetails(""); }}><Text style={styles.smallBtnAltText}>Cancel</Text></HoverPressable>
            </View>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>My requests (borrower)</Text>
          {mine.length === 0 ? <Text style={styles.muted}>No requests yet.</Text> : mine.map((b) => (
            <View key={b.id} style={styles.row}>
              <Text style={styles.itemTitle}>{b.tool.title}</Text>
              <Text style={styles.meta}>{b.status} · {b.borrowDays} day(s) · due {fmt(b.returnDueAt)}</Text>
              <Text style={styles.muted}>Use: {b.intendedUse}</Text>
              <Text style={styles.muted}>{handoffDetail(b)}</Text>
              {b.status === "RETURNED" ? <Text style={styles.successText}>{b.trustPenalty ? `Returned. Late return penalty applied (-${b.trustPenalty} trust).` : "Returned successfully. Salamat sa maayos na pagbalik!"}</Text> : null}
              {b.trustPenalty ? <Text style={styles.penalty}>Trust penalty: -{b.trustPenalty}</Text> : null}
              <View style={styles.actions}>
                {["PENDING", "APPROVED"].includes(b.status) && <HoverPressable style={styles.smallBtnAlt} disabled={busyId===b.id} onPress={() => void act(b.id, "cancel")}><Text style={styles.smallBtnAltText}>Cancel</Text></HoverPressable>}
                <HoverPressable style={styles.smallBtnAlt} disabled={busyId===b.id} onPress={() => setReportFor(b.id)}><Text style={styles.smallBtnAltText}>Report</Text></HoverPressable>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Incoming requests (owner)</Text>
          {incoming.length === 0 ? <Text style={styles.muted}>No incoming requests.</Text> : incoming.map((b) => (
            <View key={b.id} style={styles.row}>
              <Text style={styles.itemTitle}>{b.tool.title}</Text>
              <Text style={styles.meta}>
                {b.status} • borrower: {b.borrower?.name ?? "?"} (Trust <TrustScoreText score={b.borrower?.trustScore ?? 100} />)
              </Text>
              {typeof b.borrower?.provenReports === "number" && b.borrower.provenReports > 0 ? <Text style={styles.warnText}>Proven reports: {b.borrower.provenReports} (resolved)</Text> : null}
              {typeof b.borrower?.trustScore === "number" && b.borrower.trustScore < 70 ? <Text style={styles.warnText}>Low trust score - review carefully before approving.</Text> : null}
              <Text style={styles.muted}>Use: {b.intendedUse} · {b.borrowDays} day(s) · due {fmt(b.returnDueAt)}</Text>
              <Text style={styles.muted}>{handoffDetail(b)}</Text>
              <View style={styles.actions}>
                {b.status === "PENDING" && <HoverPressable style={styles.smallBtn} disabled={busyId===b.id} onPress={() => void act(b.id, "approve")}><Text style={styles.smallBtnText}>Approve</Text></HoverPressable>}
                {b.status === "PENDING" && <HoverPressable style={styles.smallBtnAlt} disabled={busyId===b.id} onPress={() => void act(b.id, "decline")}><Text style={styles.smallBtnAltText}>Decline</Text></HoverPressable>}
                {b.status === "APPROVED" && <HoverPressable style={styles.smallBtn} disabled={busyId===b.id} onPress={() => void act(b.id, "picked_up")}><Text style={styles.smallBtnText}>Mark picked up</Text></HoverPressable>}
                {["APPROVED", "PICKED_UP", "OVERDUE"].includes(b.status) && <HoverPressable style={styles.smallBtn} disabled={busyId===b.id} onPress={() => void act(b.id, "returned")}><Text style={styles.smallBtnText}>Confirm return</Text></HoverPressable>}
                <HoverPressable style={styles.smallBtnAlt} disabled={busyId===b.id} onPress={() => setReportFor(b.id)}><Text style={styles.smallBtnAltText}>Report</Text></HoverPressable>
              </View>
            </View>
          ))}
        </View>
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
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#2D241C" },
  title: { fontSize: 22, fontWeight: "800", color: "#2D241C" },
  row: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: "#F0E6D2", gap: 4 },
  itemTitle: { fontSize: 15, fontWeight: "800", color: "#2D241C" },
  meta: { fontSize: 12, color: "#1E5B3F", fontWeight: "700" },
  muted: { fontSize: 13, color: "#6A5A45", lineHeight: 19 },
  penalty: { fontSize: 12, color: "#B33A2B", fontWeight: "700" },
  warnText: { fontSize: 12, color: "#A14A1A", fontWeight: "700", marginTop: 2 },
  successText: { fontSize: 12, color: "#1E7A45", fontWeight: "700", marginTop: 2 },
  msg: { fontSize: 13, color: "#5B3A1A", paddingHorizontal: 4 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  btn: { backgroundColor: "#F2B94B", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 6 },
  btnText: { color: "#3D2A10", fontWeight: "800" },
  smallBtn: { backgroundColor: "#F2B94B", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  smallBtnText: { color: "#3D2A10", fontWeight: "800", fontSize: 12 },
  smallBtnAlt: { backgroundColor: "#FFF1D6", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: "#E6D6B8" },
  smallBtnAltText: { color: "#6A4A1E", fontWeight: "800", fontSize: 12 },
  smallBtnActive: { backgroundColor: "#1E5B3F", borderColor: "#1E5B3F" },
  smallBtnTextActive: { color: "#FFFDF7" },
  input: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFCF7", color: "#2D241C", minHeight: 60, textAlignVertical: "top" },
});
