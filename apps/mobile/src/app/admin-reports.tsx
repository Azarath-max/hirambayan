import { useCallback, useState } from "react";
import { Image, Linking, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { API_BASE_URL, useAuth } from "../lib/auth";
import { reportReasonLabel } from "../lib/reports";
import { HoverPressable } from "../components/HoverPressable";

type ReportEvent = { id: string; fromStatus?: string | null; toStatus: string; note?: string | null; createdAt: string };
type Person = { id: string; name: string; area?: string | null };
type ReportBooking = {
  id: string;
  status: string;
  startDate: string;
  returnDueAt: string;
  borrowDays: number;
  handoffMethod?: string | null;
  deliveryPlan?: string | null;
  handoffNote?: string | null;
  borrower?: Person | null;
  tool?: { id: string; title: string; owner?: Person | null } | null;
};
type Report = {
  id: string;
  reason: string;
  details?: string | null;
  evidenceUrl?: string | null;
  adminNote?: string | null;
  status: string;
  createdAt: string;
  bookingId?: string | null;
  targetUserId?: string | null;
  reporter?: Person | null;
  tool?: { title: string } | null;
  booking?: ReportBooking | null;
  target?: Person | null;
  events?: ReportEvent[];
};

const HANDOFF_LABELS: Record<string, string> = {
  MEETUP: "Meet up",
  PICKUP: "Pick up at owner",
  DELIVERY: "Delivery",
};
const DELIVERY_PLAN_LABELS: Record<string, string> = {
  BORROWER_COURIER: "Borrower books courier and pays",
  OWNER_DELIVERY: "Owner arranges delivery; fee agreed",
  MEET_HALFWAY: "Meet halfway; borrower covers fare",
};

function handoffText(booking?: ReportBooking | null): string {
  if (!booking) return "Not available";
  const method = HANDOFF_LABELS[booking.handoffMethod ?? "MEETUP"] ?? booking.handoffMethod ?? "Meet up";
  const plan = booking.handoffMethod === "DELIVERY" && booking.deliveryPlan
    ? DELIVERY_PLAN_LABELS[booking.deliveryPlan] ?? booking.deliveryPlan
    : null;
  const parts = [method, plan ? `Plan: ${plan}` : null, booking.handoffNote ? `Note: ${booking.handoffNote}` : null].filter(Boolean);
  return parts.join(" · ");
}

function evidenceImageUrl(url?: string | null): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

function AccountLink({ person }: { person?: Person | null }) {
  if (!person) return <Text style={styles.muted}>—</Text>;
  return (
    <Link href={{ pathname: "/admin-users", params: { userId: person.id } }} asChild>
      <HoverPressable style={styles.accountLink} accessibilityRole="link">
        <Text style={styles.accountLinkText}>{person.name} · view account</Text>
      </HoverPressable>
    </Link>
  );
}

function PersonRow({ label, person }: { label: string; person?: Person | null }) {
  return (
    <View style={styles.personRow}>
      <Text style={styles.muted}>{label}:</Text>
      <AccountLink person={person} />
    </View>
  );
}

export default function AdminReportsScreen() {
  const { auth, authFetch } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!auth) return;
    setError(null);
    try {
      const res = await authFetch("/reports");
      const data = (await res.json()) as { reports?: Report[]; error?: { message?: string } };
      if (!res.ok) { setError(data.error?.message ?? "Could not load reports (admin only)."); return; }
      setReports(data.reports ?? []);
    } catch {
      setError("Network error while loading reports.");
    }
  }, [auth, authFetch]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function setStatus(id: string, status: string) {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const note = (notes[id] ?? "").trim();
      const res = await authFetch(`/reports/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, adminNote: note || undefined }),
      });
      const data = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(data.error?.message ?? "Could not update report.");
        return;
      }
      setError(null);
      setMsg(`Report marked ${status}.`);
      await load();
    } catch {
      setError("Network error while updating report.");
    } finally {
      setBusy(false);
    }
  }

  async function removeReport(id: string) {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await authFetch(`/reports/${id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setError(data.error?.message ?? "Could not delete report.");
        return;
      }
      setError(null);
      setMsg("Report deleted.");
      setConfirmDeleteId(null);
      setNotes((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      await load();
    } catch {
      setError("Network error while deleting report.");
    } finally {
      setBusy(false);
    }
  }

  if (!auth) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}><Text style={styles.muted}>Log in as admin.</Text></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Admin</Text>
          <Text style={styles.title}>Reports</Text>
          <Text style={styles.sub}>Check the evidence and booking context before marking a report reviewed, resolved, or dismissed.</Text>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        {msg ? <Text style={styles.success}>{msg}</Text> : null}
        <View style={styles.card}>
          {reports.length === 0 ? <Text style={styles.muted}>No reports.</Text> : reports.map((r) => {
            const evidenceUrl = evidenceImageUrl(r.evidenceUrl);
            const booking = r.booking ?? null;
            const owner = booking?.tool?.owner ?? null;
            const noteValue = notes[r.id] ?? r.adminNote ?? "";
            return (
              <View key={r.id} style={styles.row}>
                <Text style={styles.itemTitle}>{reportReasonLabel(r.reason)} · {r.status}</Text>
                <View style={styles.contextBox}>
                  <PersonRow label="Reporter" person={r.reporter} />
                  <PersonRow label="Borrower" person={booking?.borrower} />
                  <PersonRow label="Owner" person={owner} />
                  {r.target ? <PersonRow label="Reported user" person={r.target} /> : null}
                </View>
                <Text style={styles.muted}>Tool: {r.tool?.title ?? booking?.tool?.title ?? "—"}</Text>
                <Text style={styles.muted}>Submitted: {new Date(r.createdAt).toLocaleString()}</Text>

                <Text style={styles.sectionLabel}>Report details</Text>
                <Text style={styles.body}>{r.details?.trim() || "No extra details provided."}</Text>

                <Text style={styles.sectionLabel}>Evidence</Text>
                {evidenceUrl ? (
                  <>
                    <Image source={{ uri: evidenceUrl }} style={styles.photo} resizeMode="cover" />
                    <HoverPressable style={styles.linkBtn} onPress={() => void Linking.openURL(evidenceUrl)}>
                      <Text style={styles.linkBtnText}>Open full image</Text>
                    </HoverPressable>
                  </>
                ) : (
                  <Text style={styles.muted}>No evidence image attached.</Text>
                )}

                <Text style={styles.sectionLabel}>Booking context</Text>
                {booking ? (
                  <View style={styles.contextBox}>
                    <Text style={styles.muted}>Status: {booking.status} · {booking.borrowDays} day(s) · due {booking.returnDueAt.slice(0, 10)}</Text>
                    <Text style={styles.muted}>Handoff: {handoffText(booking)}</Text>
                  </View>
                ) : (
                  <Text style={styles.muted}>Booking details unavailable{r.bookingId ? ` (${r.bookingId})` : ""}.</Text>
                )}

                <Text style={styles.sectionLabel}>Verification note</Text>
                <TextInput
                  style={styles.input}
                  value={noteValue}
                  onChangeText={(text) => setNotes((prev) => ({ ...prev, [r.id]: text }))}
                  placeholder="What did you check? e.g. photo confirms damage"
                  multiline
                />
                {r.adminNote && notes[r.id] === undefined ? <Text style={styles.muted}>Saved note: {r.adminNote}</Text> : null}

                {r.events && r.events.length > 0 ? (
                  <View style={styles.eventsBox}>
                    <Text style={styles.sectionLabel}>History</Text>
                    {r.events.slice(0, 5).map((e) => (
                      <Text key={e.id} style={styles.muted}>
                        {new Date(e.createdAt).toLocaleString()}: {e.fromStatus ?? "—"} → {e.toStatus}{e.note ? ` (${e.note})` : ""}
                      </Text>
                    ))}
                  </View>
                ) : null}

                <View style={styles.actions}>
                  {(["REVIEWED", "RESOLVED", "DISMISSED"] as const).map((s) => (
                    <HoverPressable key={s} style={styles.btn} onPress={() => void setStatus(r.id, s)} disabled={busy}>
                      <Text style={styles.btnText}>{s}</Text>
                    </HoverPressable>
                  ))}
                  {confirmDeleteId === r.id ? (
                    <>
                      <HoverPressable style={styles.deleteBtn} onPress={() => void removeReport(r.id)} disabled={busy}>
                        <Text style={styles.deleteBtnText}>Confirm delete</Text>
                      </HoverPressable>
                      <HoverPressable style={styles.btn} onPress={() => setConfirmDeleteId(null)} disabled={busy}>
                        <Text style={styles.btnText}>Cancel</Text>
                      </HoverPressable>
                    </>
                  ) : (
                    <HoverPressable style={styles.deleteBtn} onPress={() => setConfirmDeleteId(r.id)} disabled={busy}>
                      <Text style={styles.deleteBtnText}>Delete</Text>
                    </HoverPressable>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 22, padding: 22, gap: 8, borderWidth: 1, borderColor: "#2A6A4C" },
  eyebrow: { color: "#F3D27A", fontWeight: "800", fontSize: 12, textTransform: "uppercase" },
  title: { color: "#FFF9EF", fontSize: 30, fontWeight: "900" },
  sub: { color: "#E6EFE8", fontSize: 14, lineHeight: 21 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  row: { paddingVertical: 14, borderTopWidth: 1, borderTopColor: "#F0E6D2", gap: 6 },
  itemTitle: { fontSize: 15, fontWeight: "800", color: "#2D241C" },
  sectionLabel: { fontSize: 11, fontWeight: "800", color: "#7A5A3A", textTransform: "uppercase", letterSpacing: 0.4, marginTop: 6 },
  body: { fontSize: 13, color: "#3D2E20", lineHeight: 19 },
  muted: { fontSize: 12, color: "#7A6A5A", lineHeight: 18 },
  contextBox: { backgroundColor: "#FAF6EE", borderRadius: 10, padding: 10, gap: 4, borderWidth: 1, borderColor: "#EFE3D0" },
  personRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: 6 },
  accountLink: { backgroundColor: "#EAF4EC", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: "#CFE3D6" },
  accountLinkText: { color: "#1E5B3F", fontWeight: "800", fontSize: 12 },
  eventsBox: { gap: 2, marginTop: 2 },
  photo: { width: "100%", height: 220, borderRadius: 12, backgroundColor: "#EFE7DA" },
  input: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFCF7", color: "#2D241C", minHeight: 70, textAlignVertical: "top" },
  linkBtn: { alignSelf: "flex-start", backgroundColor: "#FFF1D6", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: "#E6D6B8" },
  linkBtnText: { color: "#6A4A1E", fontWeight: "800", fontSize: 12 },
  error: { color: "#B33A2B", fontSize: 13, fontWeight: "700" },
  success: { color: "#1E7A45", fontSize: 13, fontWeight: "700" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  btn: { backgroundColor: "#FFF1D6", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: "#E6D6B8" },
  btnText: { color: "#6A4A1E", fontWeight: "800", fontSize: 12 },
  deleteBtn: { backgroundColor: "#FDECEA", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderColor: "#E8B4AC" },
  deleteBtnText: { color: "#B33A2B", fontWeight: "800", fontSize: 12 },
});
