import { useEffect, useMemo, useState } from "react";
import { Alert, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, useLocalSearchParams } from "expo-router";
import { API_BASE_URL, useAuth } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";
import { ScrollTopButton, useScrollToTop } from "../components/ScrollToTop";
import { trustLabel, trustTier } from "../lib/trust";
import { TrustScoreText } from "../components/TrustScoreText";

type BookingResponse = {
  booking?: { id: string; status: string; returnDueAt: string; borrowDays: number; intendedUse: string };
  error?: { message?: string; code?: string; details?: unknown };
};

function toIsoDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
function addDays(dateStr: string, days: number): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const date = new Date(`${dateStr}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

export default function BorrowScreen() {
  const { auth, authFetch } = useAuth();
  const top = useScrollToTop();
  const params = useLocalSearchParams<{ toolId?: string }>();
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [toolId, setToolId] = useState(typeof params.toolId === "string" ? params.toolId : "");
  const [startDate, setStartDate] = useState(toIsoDateInput(tomorrow));
  const [borrowDays, setBorrowDays] = useState("3");
  const [intendedUse, setIntendedUse] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [toolInfo, setToolInfo] = useState<{ title?: string; owner?: { name?: string; area?: string | null } } | null>(null);

  useEffect(() => {
    const id = toolId.trim();
    if (!id) { setToolInfo(null); return; }
    (async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/tools/${encodeURIComponent(id)}`);
        const data = (await res.json()) as { tool?: { title?: string; owner?: { name?: string; area?: string | null } } };
        setToolInfo(res.ok ? (data.tool ?? null) : null);
      } catch { setToolInfo(null); }
    })();
  }, [toolId]);

  const daysNum = Number.parseInt(borrowDays, 10);
  const returnDue = useMemo(() => {
    if (!Number.isFinite(daysNum) || daysNum < 1) return null;
    return addDays(startDate, daysNum);
  }, [startDate, daysNum]);

  async function submit() {
    setResult(null);
    if (!auth) return setResult("Please log in / create an account first.");
    if (!toolId.trim()) return setResult("Tool ID is required.");
    if (!Number.isFinite(daysNum) || daysNum < 1 || daysNum > 30) return setResult("Borrow days must be 1 to 30.");
    if (intendedUse.trim().length < 3) return setResult("Please enter what you'll use the tool for.");
    const start = addDays(startDate, 0);
    if (!start) return setResult("Start date must be YYYY-MM-DD.");
    if (!returnDue) return setResult("Return due date could not be computed.");
    if (!agreed) return setResult("Please agree to the borrowing agreement before submitting.");

    setSubmitting(true);
    try {
      const res = await authFetch("/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolId: toolId.trim(),
          startDate: start.toISOString(),
          borrowDays: daysNum,
          intendedUse: intendedUse.trim(),
          agreementAccepted: true,
          agreementVersion: "v1",
        }),
      });
      const data = (await res.json()) as BookingResponse;
      if (!res.ok || !data.booking) {
        setResult(`Error: ${data.error?.message ?? data.error?.code ?? "Request failed"}`);
        return;
      }
      const due = new Date(data.booking.returnDueAt).toISOString().slice(0, 10);
      setResult(`Booking created (${data.booking.status}). Return due: ${due}. ID: ${data.booking.id}`);
      Alert.alert("Hiram request sent", `Return due: ${due}`);
    } catch {
      setResult("Network error. Check API and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView ref={top.ref} onScroll={top.onScroll} scrollEventThrottle={16} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Hiram request</Text>
          <Text style={styles.title}>Borrow with clear usapan</Text>
          <Text style={styles.subtitle}>Quick form: how long, what for, return date. One-tap agreement keeps it fair.</Text>
        </View>

        {!auth ? (
          <View style={styles.card}>
            <Text style={styles.label}>Account needed</Text>
            <Text style={styles.hint}>Log in or create an account (alias/nickname) to borrow.</Text>
            <Link href="/account" asChild><HoverPressable style={styles.button}><Text style={styles.buttonText}>Go to Account</Text></HoverPressable></Link>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.hint}>Borrowing as: {auth.user.name} (Trust: <TrustScoreText score={auth.user.trustScore ?? 100} />)</Text>
            {toolInfo ? (
              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>{toolInfo.title ?? "Item"}</Text>
                <Text style={styles.noteText}>Owner: {toolInfo.owner?.name ?? "Neighbor"}{toolInfo.owner?.area ? ` · ${toolInfo.owner.area}` : " · area not set"}</Text>
                {auth?.user?.area && toolInfo.owner?.area && auth.user.area.trim().toLowerCase() !== toolInfo.owner.area.trim().toLowerCase() ? (
                  <Text style={styles.warnText}>Different area from yours. Agree on a safe public meetup/return plan before borrowing.</Text>
                ) : null}
                {!toolInfo.owner?.area ? <Text style={styles.warnText}>Owner area not set. Confirm meetup/return details before borrowing.</Text> : null}
              </View>
            ) : null}
            <Text style={styles.label}>Tool ID</Text>
            <TextInput style={styles.input} value={toolId} onChangeText={setToolId} placeholder="Paste tool ID" autoCapitalize="none" />
            <Text style={styles.label}>Start date (YYYY-MM-DD)</Text>
            <TextInput style={styles.input} value={startDate} onChangeText={setStartDate} placeholder="2026-12-22" autoCapitalize="none" />
            <Text style={styles.label}>How long? (days)</Text>
            <TextInput style={styles.input} value={borrowDays} onChangeText={setBorrowDays} placeholder="3" keyboardType="number-pad" />
            <Text style={styles.label}>What will you use it for?</Text>
            <TextInput style={[styles.input, styles.multiline]} value={intendedUse} onChangeText={setIntendedUse} placeholder="e.g. Pagkakabit ng shelf sa bahay" multiline />

            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>Return due date</Text>
              <Text style={styles.summaryValue}>{returnDue ? returnDue.toISOString().slice(0, 10) : "Enter valid start date + days"}</Text>
              <Text style={styles.summaryHint}>Rule: late return = -5 trust score/day (max -50).</Text>
            </View>

            <HoverPressable style={styles.agreeRow} onPress={() => setAgreed((v) => !v)}>
              <View style={[styles.checkbox, agreed && styles.checkboxChecked]}><Text style={styles.checkboxMark}>{agreed ? "✓" : ""}</Text></View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.agreeTitle}>I agree to the HiramBayan Borrowing Agreement</Text>
                <Text style={styles.agreeText}>I will use it for the stated purpose, care for it, and return it on or before the due date. Late return or misuse may deduct trust score and be recorded. If the item is not returned or is overdue, the user may be subjected to legal matters.</Text>
              </View>
            </HoverPressable>

            <HoverPressable style={[styles.button, (submitting || !agreed) && styles.buttonDisabled]} onPress={() => void submit()} disabled={submitting}>
              <Text style={styles.buttonText}>{submitting ? "Sending..." : "Submit hiram request"}</Text>
            </HoverPressable>
            {result ? <Text style={styles.result}>{result}</Text> : null}
          </View>
        )}
        <Text style={styles.footerHint}>API: {API_BASE_URL}</Text>
      </ScrollView>
      <ScrollTopButton visible={top.show} onPress={top.scrollToTop} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 22, padding: 22, gap: 8, borderWidth: 1, borderColor: "#2A6A4C" },
  eyebrow: { color: "#F9D77E", fontWeight: "800", fontSize: 12, textTransform: "uppercase" },
  title: { color: "#FFFDF7", fontSize: 30, fontWeight: "900", lineHeight: 36 },
  subtitle: { color: "#EAF4EC", fontSize: 14, lineHeight: 21 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  label: { fontSize: 13, fontWeight: "700", color: "#5B3A1A" },
  input: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFCF7", color: "#2D241C" },
  multiline: { minHeight: 80, textAlignVertical: "top" },
  summary: { backgroundColor: "#FFF1D6", borderRadius: 12, padding: 12, gap: 4 },
  summaryTitle: { fontSize: 12, fontWeight: "800", color: "#6A4A1E", textTransform: "uppercase" },
  summaryValue: { fontSize: 18, fontWeight: "800", color: "#2D241C" },
  summaryHint: { fontSize: 12, lineHeight: 18, color: "#6A5A45" },
  agreeRow: { flexDirection: "row", gap: 10, alignItems: "flex-start", paddingVertical: 6 },
  checkbox: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: "#1E5B3F", alignItems: "center", justifyContent: "center", backgroundColor: "#FFFDF7" },
  checkboxChecked: { backgroundColor: "#1E5B3F" },
  checkboxMark: { color: "#FFFDF7", fontWeight: "900" },
  agreeTitle: { fontSize: 13, fontWeight: "800", color: "#2D241C" },
  agreeText: { fontSize: 12, lineHeight: 18, color: "#5A4A3A" },
  button: { backgroundColor: "#F2B94B", paddingVertical: 12, borderRadius: 10, alignItems: "center", marginTop: 4 },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#3D2A10", fontWeight: "800", fontSize: 15 },
  result: { fontSize: 13, lineHeight: 19, color: "#2D241C" },
  hint: { fontSize: 12, color: "#7A6A5A", lineHeight: 18 },
  noteBox: { backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#ECDDC2", borderRadius: 12, padding: 12, gap: 4 },
  noteTitle: { fontSize: 14, fontWeight: "800", color: "#2D241C" },
  noteText: { fontSize: 12, color: "#5A4A3A" },
  warnText: { fontSize: 12, color: "#A14A1A", lineHeight: 18, fontWeight: "700" },
  footerHint: { fontSize: 11, color: "#8A7A6A", textAlign: "center" },
});
