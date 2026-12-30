import { useCallback, useRef, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useAuth } from "../lib/auth";
import { useMessages } from "../lib/messages";
import { HoverPressable } from "../components/HoverPressable";

type Message = { id: string; senderId: string; receiverId: string; body: string; createdAt: string };
type OtherUser = { id: string; name: string; area?: string | null };
type ThreadResponse = {
  messages?: Message[];
  other?: OtherUser;
  me?: { id: string; name: string };
  error?: { message?: string };
};

function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default function MessageThreadScreen() {
  const { auth, authFetch } = useAuth();
  const { refresh } = useMessages();
  const params = useLocalSearchParams<{ bookingId?: string; item?: string; other?: string; role?: string }>();
  const bookingId = param(params.bookingId);
  const itemTitle = param(params.item).trim() || "this booking";
  const otherParam = param(params.other).trim();
  const role = param(params.role);
  const latestMessageId = useRef("");

  const [messages, setMessages] = useState<Message[]>([]);
  const [other, setOther] = useState<OtherUser | null>(null);
  const [meId, setMeId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (!auth || !bookingId) return;
    if (!quiet) setLoading(true);
    try {
      const res = await authFetch(`/bookings/${encodeURIComponent(bookingId)}/messages`);
      const data = (await res.json().catch(() => ({}))) as ThreadResponse;
      if (!res.ok) {
        setError(data.error?.message ?? "Could not load messages.");
        return;
      }
      setError(null);
      const list = data.messages ?? [];
      setMessages(list);
      setOther(data.other ?? null);
      setMeId(data.me?.id ?? auth.user.id);
      const latestId = list.length ? list[list.length - 1].id : "";
      if (latestId !== latestMessageId.current) {
        latestMessageId.current = latestId;
        void refresh(true);
      }
    } catch {
      if (!quiet) setError("Network error while loading messages.");
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [auth, authFetch, bookingId, refresh]);

  useFocusEffect(useCallback(() => {
    void load();
    const timer = setInterval(() => { void load(true); }, 6000);
    return () => clearInterval(timer);
  }, [load]));

  async function send() {
    if (busy || !auth || !bookingId) return;
    const body = text.trim();
    if (!body) { setError("Type a message first."); return; }
    setBusy(true);
    setError(null);
    try {
      const res = await authFetch(`/bookings/${encodeURIComponent(bookingId)}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body }),
      });
      const data = (await res.json().catch(() => ({}))) as { message?: Message; error?: { message?: string } };
      if (!res.ok || !data.message) {
        setError(data.error?.message ?? "Could not send message.");
        return;
      }
      setText("");
      await load(true);
    } catch {
      setError("Network error while sending message.");
    } finally {
      setBusy(false);
    }
  }

  if (!auth) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Booking messages</Text>
            <Text style={styles.muted}>Log in to message the other person in this booking.</Text>
            <Link href="/account" asChild><HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>Go to Account</Text></HoverPressable></Link>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!bookingId) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Booking messages</Text>
            <Text style={styles.muted}>This message link is missing a booking. Open Messages or My Bookings and try again.</Text>
            <Link href="/messages" asChild><HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>Open Messages</Text></HoverPressable></Link>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const otherName = other?.name ?? (otherParam || "the other person");
  const otherMeta = other?.area ? ` · ${other.area}` : "";

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>Booking messages</Text>
          <Text style={styles.heroTitle}>{itemTitle}</Text>
          <Text style={styles.heroSub}>With {otherName}{otherMeta}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.precaution}>
            <Text style={styles.precautionTitle}>Safety reminder</Text>
            <Text style={styles.precautionText}>
              Keep booking chats inside HiramBayan. Never share passwords, OTPs, or bank details. Meet in a safe public place and inspect the item before borrowing.
            </Text>
          </View>
          <Text style={styles.sectionTitle}>
            {role === "owner" ? `Reply to ${otherName}` : `Ask ${otherName}`}
          </Text>
          <Text style={styles.hint}>
            {role === "owner"
              ? "Share the exact pickup address, who to ask for, and the best pickup time so the borrower can book the courier."
              : "Ask for the exact pickup address, who to ask for, and the best pickup time. Keep delivery and payment arrangements inside this chat."}
          </Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {loading && messages.length === 0 ? <Text style={styles.muted}>Loading messages...</Text> : null}
          {!loading && messages.length === 0 ? (
            <Text style={styles.empty}>No messages yet. Start the conversation below.</Text>
          ) : null}

          <View style={styles.thread}>
            {messages.map((m) => {
              const mine = m.senderId === (meId ?? auth.user.id);
              return (
                <View key={m.id} style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs]}>
                  <Text style={[styles.bubbleText, mine && styles.bubbleTextMine]}>{m.body}</Text>
                  <Text style={[styles.bubbleTime, mine && styles.bubbleTimeMine]}>
                    {new Date(m.createdAt).toLocaleString()}
                  </Text>
                </View>
              );
            })}
          </View>

          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder={`Message ${otherName}...`}
            maxLength={1000}
            multiline
          />
          <View style={styles.actions}>
            <HoverPressable style={styles.primaryButton} onPress={() => void send()} disabled={busy}>
              <Text style={styles.primaryButtonText}>{busy ? "Sending..." : "Send message"}</Text>
            </HoverPressable>
            <Link href="/my-bookings" asChild>
              <HoverPressable style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>My Bookings</Text></HoverPressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 16, paddingBottom: 40 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 22, padding: 22, gap: 6, borderWidth: 1, borderColor: "#2A6A4C" },
  eyebrow: { color: "#F9D77E", fontWeight: "800", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.6 },
  heroTitle: { color: "#FFFDF7", fontSize: 26, lineHeight: 32, fontWeight: "900" },
  heroSub: { color: "#EAF4EC", fontSize: 14, lineHeight: 20 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#2D241C" },
  hint: { fontSize: 12, color: "#6A5A45", lineHeight: 18 },
  muted: { fontSize: 13, color: "#6A5A45", lineHeight: 19 },
  error: { fontSize: 13, color: "#B33A2B", fontWeight: "700" },
  empty: { fontSize: 13, color: "#7A6A5A", textAlign: "center", paddingVertical: 14 },
  thread: { gap: 8 },
  bubble: { maxWidth: "86%", borderRadius: 14, paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  bubbleMine: { alignSelf: "flex-end", backgroundColor: "#1E5B3F" },
  bubbleTheirs: { alignSelf: "flex-start", backgroundColor: "#FFF1D6", borderWidth: 1, borderColor: "#E6D6B8" },
  bubbleText: { fontSize: 14, lineHeight: 20, color: "#2D241C" },
  bubbleTextMine: { color: "#FFFDF7" },
  bubbleTime: { fontSize: 10, color: "#8A6A3A" },
  bubbleTimeMine: { color: "#CFE3D6" },
  input: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFCF7", color: "#2D241C", minHeight: 72, textAlignVertical: "top" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  primaryButton: { backgroundColor: "#F2B94B", paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, alignItems: "center" },
  primaryButtonText: { color: "#3D2A10", fontWeight: "900", fontSize: 14 },
  secondaryButton: { backgroundColor: "#FFF1D6", paddingVertical: 11, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: "#E6D6B8", alignItems: "center" },
  secondaryButtonText: { color: "#6A4A1E", fontWeight: "800", fontSize: 13 },
  precaution: { backgroundColor: "#FFF7E0", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 3, borderWidth: 1, borderColor: "#EBD39B" },
  precautionTitle: { fontSize: 12, fontWeight: "800", color: "#7A4A10", textTransform: "uppercase", letterSpacing: 0.4 },
  precautionText: { fontSize: 12, lineHeight: 18, color: "#6A4A1E" },
});
