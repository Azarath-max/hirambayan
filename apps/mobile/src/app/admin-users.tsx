import { useCallback, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useAuth } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";

type AdminUser = {
  id: string;
  name: string;
  email?: string | null;
  area?: string | null;
  bio?: string | null;
  role: string;
  trustScore: number;
  createdAt: string;
  avatarUrl?: string | null;
  _count?: { tools: number; bookings: number };
  linkedAccounts?: number;
  deletedAt?: string | null;
};

export default function AdminUsersScreen() {
  const { auth, authFetch } = useAuth();
  const params = useLocalSearchParams<{ userId?: string }>();
  const userId = typeof params.userId === "string" ? params.userId.trim() : "";
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [q, setQ] = useState(userId);
  const [appliedQ, setAppliedQ] = useState(userId);
  const [sort, setSort] = useState<"created_desc" | "created_asc">("created_desc");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (query: string, sortOrder: "created_desc" | "created_asc") => {
    if (!auth) return;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      params.set("sort", sortOrder);
      const res = await authFetch(`/admin/users?${params.toString()}`);
      const data = (await res.json()) as { users?: AdminUser[]; total?: number; error?: { message?: string } };
      if (!res.ok) {
        setError(data.error?.message ?? "Could not load users (admin only).");
        setUsers([]);
        return;
      }
      setUsers(data.users ?? []);
      setTotal(data.total ?? data.users?.length ?? 0);
    } catch {
      setError("Network error. Check API and try again.");
    } finally {
      setLoading(false);
    }
  }, [auth, authFetch]);

  useFocusEffect(useCallback(() => { void load(appliedQ, sort); }, [load, appliedQ, sort]));

  if (!auth) return <SafeAreaView style={styles.safe}><View style={styles.container}><Text style={styles.muted}>Log in as admin.</Text></View></SafeAreaView>;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Admin</Text>
          <Text style={styles.title}>Users</Text>
          <Text style={styles.sub}>Search users and review account creation dates.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.label}>Search</Text>
          <TextInput
            style={styles.input}
            value={q}
            onChangeText={setQ}
            placeholder="Search by name, area, role, or ID"
            autoCapitalize="none"
            returnKeyType="search"
            onSubmitEditing={() => setAppliedQ(q)}
          />
          <View style={styles.sortRow}>
            <HoverPressable style={[styles.sortBtn, sort === "created_desc" && styles.sortBtnActive]} onPress={() => { setSort("created_desc"); }}>
              <Text style={[styles.sortBtnText, sort === "created_desc" && styles.sortBtnTextActive]}>Newest first</Text>
            </HoverPressable>
            <HoverPressable style={[styles.sortBtn, sort === "created_asc" && styles.sortBtnActive]} onPress={() => { setSort("created_asc"); }}>
              <Text style={[styles.sortBtnText, sort === "created_asc" && styles.sortBtnTextActive]}>Oldest first</Text>
            </HoverPressable>
            <HoverPressable style={styles.sortBtn} onPress={() => { setAppliedQ(q); void load(q, sort); }} disabled={loading}>
              <Text style={styles.sortBtnText}>{loading ? "..." : "Search"}</Text>
            </HoverPressable>
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Text style={styles.muted}>Showing {users.length} of {total} user{total === 1 ? "" : "s"}</Text>
        </View>

        <View style={styles.card}>
          {users.length === 0 && !loading ? <Text style={styles.muted}>No users found.</Text> : users.map((u) => (
            <View key={u.id} style={[styles.row, userId && u.id === userId && styles.rowFocused]}>
              {userId && u.id === userId ? <Text style={styles.focusedLabel}>Account from report</Text> : null}
              <View style={styles.rowTop}>
                <Text style={styles.itemTitle}>{u.name}</Text>
                <Text style={styles.roleBadge}>{u.role}{u.deletedAt ? " · DELETED" : ""}</Text>
              </View>
              <Text style={styles.muted}>Trust: {u.trustScore} · Area: {u.area || "—"}</Text>
              {u.email ? <Text style={styles.muted}>Email: {u.email}</Text> : null}
              {u.bio ? <Text style={styles.body}>Bio: {u.bio}</Text> : null}
              <Text style={styles.muted}>Created: {new Date(u.createdAt).toLocaleString()}{u.deletedAt ? ` · Deleted: ${new Date(u.deletedAt).toLocaleString()}` : ""}</Text>
              {typeof u.linkedAccounts === "number" && u.linkedAccounts > 0 ? <Text style={styles.warn}>Linked accounts on same device: {u.linkedAccounts}</Text> : null}
              <Text style={styles.meta}>ID: {u.id}{u._count ? ` · Tools: ${u._count.tools} · Bookings: ${u._count.bookings}` : ""}</Text>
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
  label: { fontSize: 13, fontWeight: "700", color: "#5B3A1A" },
  input: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFCF7", color: "#2D241C" },
  sortRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  sortBtn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: 10, backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#E6D6B8" },
  sortBtnActive: { backgroundColor: "#1E5B3F", borderColor: "#1E5B3F" },
  sortBtnText: { color: "#5B3A1A", fontWeight: "800", fontSize: 12 },
  sortBtnTextActive: { color: "#FFFDF7" },
  row: { paddingVertical: 10, borderTopWidth: 1, borderTopColor: "#F0E6D2", gap: 4 },
  rowFocused: { backgroundColor: "#F4F8F4", borderLeftWidth: 3, borderLeftColor: "#1E5B3F", paddingLeft: 10, borderRadius: 8 },
  focusedLabel: { fontSize: 11, fontWeight: "800", color: "#1E5B3F", textTransform: "uppercase", letterSpacing: 0.4 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  body: { fontSize: 12, color: "#5A4A3A", lineHeight: 18 },
  warn: { fontSize: 12, color: "#A14A1A", fontWeight: "700" },
  itemTitle: { fontSize: 15, fontWeight: "800", color: "#2D241C", flex: 1 },
  roleBadge: { fontSize: 11, fontWeight: "800", color: "#1E5B3F", backgroundColor: "#EAF4EC", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  muted: { fontSize: 12, color: "#7A6A5A", lineHeight: 18 },
  meta: { fontSize: 11, color: "#8A7A6A", lineHeight: 16 },
  error: { color: "#B33A2B", fontSize: 13 },
});
