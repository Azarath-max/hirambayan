import { useCallback } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link, useFocusEffect } from "expo-router";
import { useAuth } from "../../lib/auth";
import { useMessages, type ThreadSummary } from "../../lib/messages";
import { HoverPressable } from "../../components/HoverPressable";

function threadMeta(t: ThreadSummary): string {
  const who = t.role === "borrower" ? "Owner" : "Borrower";
  const area = t.other.area ? ` · ${t.other.area}` : "";
  return `${who}: ${t.other.name}${area}`;
}

export default function MessagesInboxScreen() {
  const { auth } = useAuth();
  const { threads, unreadTotal, loading, error, refresh } = useMessages();

  useFocusEffect(useCallback(() => { void refresh(false); }, [refresh]));

  if (!auth) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Your messages</Text>
            <Text style={styles.muted}>Log in to see your booking conversations and unread messages.</Text>
            <Link href="/account" asChild>
              <HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>Go to Account</Text></HoverPressable>
            </Link>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Inbox</Text>
          <Text style={styles.heroTitle}>Messages</Text>
          <Text style={styles.heroSub}>
            {unreadTotal > 0
              ? `${unreadTotal} unread message${unreadTotal === 1 ? "" : "s"} waiting for you.`
              : "Chat with owners and borrowers about pickup, delivery, and returns."}
          </Text>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading && threads.length === 0 ? <Text style={styles.muted}>Loading conversations...</Text> : null}

        {!loading && threads.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>No conversations yet</Text>
            <Text style={styles.muted}>Open My Bookings and tap Message owner or Message borrower to start a conversation.</Text>
            <Link href="/my-bookings" asChild>
              <HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>Open My Bookings</Text></HoverPressable>
            </Link>
          </View>
        ) : null}

        {threads.map((t) => (
          <Link
            key={t.bookingId}
            href={{
              pathname: "/messages-thread",
              params: { bookingId: t.bookingId, item: t.toolTitle, other: t.other.name, role: t.role },
            }}
            asChild
          >
            <HoverPressable
              style={[styles.threadCard, t.unreadCount > 0 && styles.threadCardUnread]}
              accessibilityRole="button"
              accessibilityLabel={`${t.other.name}, ${t.toolTitle}${t.unreadCount > 0 ? `, ${t.unreadCount} unread` : ""}`}
            >
              <View style={styles.threadTop}>
                <View style={styles.threadWho}>
                  <Text style={styles.threadName} numberOfLines={1}>{t.other.name}</Text>
                  <Text style={styles.threadMeta} numberOfLines={1}>{threadMeta(t)}</Text>
                </View>
                {t.unreadCount > 0 ? (
                  <View style={styles.unreadPill}>
                    <Text style={styles.unreadPillText}>{t.unreadCount > 99 ? "99+" : t.unreadCount}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.threadItem} numberOfLines={1}>{t.toolTitle} · {t.status}</Text>
              <Text style={[styles.preview, t.unreadCount > 0 && styles.previewUnread]} numberOfLines={2}>
                {t.lastMessage
                  ? `${t.lastMessage.mine ? "You: " : ""}${t.lastMessage.body}`
                  : `No messages yet — say hello to ${t.other.name}.`}
              </Text>
              <View style={styles.threadBottom}>
                <Text style={styles.time}>
                  {t.lastMessage ? new Date(t.lastMessage.createdAt).toLocaleString() : "New conversation"}
                </Text>
                <Text style={styles.openHint}>Open chat ›</Text>
              </View>
            </HoverPressable>
          </Link>
        ))}

        <Text style={styles.autoNote}>Updates automatically. New messages also send a notification.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 12, paddingBottom: 32 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 22, padding: 22, gap: 6, borderWidth: 1, borderColor: "#2A6A4C" },
  eyebrow: { color: "#F9D77E", fontWeight: "800", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.6 },
  heroTitle: { color: "#FFFDF7", fontSize: 28, lineHeight: 34, fontWeight: "900" },
  heroSub: { color: "#EAF4EC", fontSize: 14, lineHeight: 20 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#2D241C" },
  muted: { fontSize: 13, color: "#6A5A45", lineHeight: 19 },
  error: { fontSize: 13, color: "#B33A2B", fontWeight: "700", paddingHorizontal: 4 },
  threadCard: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 14, gap: 6, borderWidth: 1, borderColor: "#ECDDC2" },
  threadCardUnread: { borderColor: "#F2B94B", backgroundColor: "#FFFCF4", borderWidth: 2 },
  threadTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  threadWho: { flex: 1, gap: 2 },
  threadName: { fontSize: 16, fontWeight: "900", color: "#2D241C" },
  threadMeta: { fontSize: 12, fontWeight: "700", color: "#1E5B3F" },
  unreadPill: { minWidth: 26, height: 24, paddingHorizontal: 7, borderRadius: 999, backgroundColor: "#B33A2B", alignItems: "center", justifyContent: "center" },
  unreadPillText: { color: "#FFFFFF", fontWeight: "900", fontSize: 12 },
  threadItem: { fontSize: 12, color: "#7A6A5A", fontWeight: "700" },
  preview: { fontSize: 13, lineHeight: 19, color: "#6A5A45" },
  previewUnread: { color: "#2D241C", fontWeight: "700" },
  threadBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 2 },
  time: { fontSize: 11, color: "#8A7A63" },
  openHint: { fontSize: 12, color: "#1E5B3F", fontWeight: "800" },
  primaryButton: { backgroundColor: "#F2B94B", paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, alignItems: "center" },
  primaryButtonText: { color: "#3D2A10", fontWeight: "900", fontSize: 14 },
  autoNote: { fontSize: 11, color: "#8A7A63", textAlign: "center", marginTop: 4 },
});
