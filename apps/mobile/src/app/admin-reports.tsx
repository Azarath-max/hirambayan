import { useCallback, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { useAuth } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";

type ReportEvent = { id: string; fromStatus?: string | null; toStatus: string; note?: string | null; createdAt: string };
type Report = { id: string; reason: string; details?: string | null; evidenceUrl?: string | null; adminNote?: string | null; status: string; createdAt: string; bookingId?: string | null; targetUserId?: string | null; reporter?: { name: string } | null; tool?: { title: string } | null; events?: ReportEvent[] };

export default function AdminReportsScreen() {
  const { auth, authFetch } = useAuth();
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!auth) return;
    setError(null);
    const res = await authFetch("/reports");
    const data = (await res.json()) as { reports?: Report[]; error?: { message?: string } };
    if (!res.ok) { setError(data.error?.message ?? "Could not load reports (admin only)."); return; }
    setReports(data.reports ?? []);
  }, [auth, authFetch]);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function setStatus(id: string, status: string) {
    setBusy(true);
    try {
      await authFetch(`/reports/${id}/status`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      await load();
    } finally { setBusy(false); }
  }

  if (!auth) return <SafeAreaView style={styles.safe}><View style={styles.container}><Text style={styles.muted}>Log in as admin.</Text></View></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Admin</Text>
          <Text style={styles.title}>Reports</Text>
          <Text style={styles.sub}>Review broken/no-return/misuse reports.</Text>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <View style={styles.card}>
          {reports.length === 0 ? <Text style={styles.muted}>No reports.</Text> : reports.map((r) => (
            <View key={r.id} style={styles.row}>
              <Text style={styles.itemTitle}>{r.reason} · {r.status}</Text>
              <Text style={styles.muted}>Tool: {r.tool?.title ?? "—"} · Reporter: {r.reporter?.name ?? "—"}</Text>
              {r.details ? <Text style={styles.body}>{r.details}</Text> : null}
              {r.evidenceUrl ? <Text style={styles.muted}>Evidence: {r.evidenceUrl}</Text> : null}
              {r.adminNote ? <Text style={styles.muted}>Admin note: {r.adminNote}</Text> : null}
              <Text style={styles.muted}>{new Date(r.createdAt).toLocaleString()}</Text>
              {r.events && r.events.length > 0 ? (
                <View style={{ gap: 2, marginTop: 2 }}>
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
              </View>
            </View>
          ))}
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
  row: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: "#F0E6D2", gap: 4 },
  itemTitle: { fontSize: 14, fontWeight: "800", color: "#2D241C" },
  body: { fontSize: 13, color: "#5A4A3A", lineHeight: 19 },
  muted: { fontSize: 12, color: "#7A6A5A", lineHeight: 18 },
  error: { color: "#B33A2B", fontSize: 13 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 },
  btn: { backgroundColor: "#FFF1D6", paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10 },
  btnText: { color: "#6A4A1E", fontWeight: "800", fontSize: 12 },
});
