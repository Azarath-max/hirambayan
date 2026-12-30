import { useCallback } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link, useFocusEffect, useRouter } from "expo-router";
import { useAuth } from "../../lib/auth";
import { useMessages, type ThreadSummary } from "../../lib/messages";
import { HoverPressable } from "../../components/HoverPressable";
import { useLang, type Lang } from "../../lib/lang";

type Copy = {
  eyebrow: string;
  title: string;
  unreadSub: (n: number) => string;
  sub: string;
  yourMessages: string;
  signInBody: string;
  goAccount: string;
  loading: string;
  emptyTitle: string;
  emptyBody: string;
  openBookings: string;
  owner: string;
  borrower: string;
  youPrefix: string;
  noMessages: (name: string) => string;
  newConversation: string;
  openChat: string;
  autoNote: string;
  unreadA11y: (n: number) => string;
  statusLabels: Record<string, string>;
};

const COPY: Record<Lang, Copy> = {
  taglish: {
    eyebrow: "Inbox",
    title: "Mensahe",
    unreadSub: (n) => `${n} unread na mensahe ang naghihintay sa iyo.`,
    sub: "Usap with owners and borrowers about pickup, delivery, at pagbalik.",
    yourMessages: "Mensahe mo",
    signInBody: "Mag-log in para makita ang mga usapan sa booking at unread messages.",
    goAccount: "Pumunta sa Account",
    loading: "Kinukuha ang mga usapan...",
    emptyTitle: "Wala pang usapan",
    emptyBody: "Buksan ang My Bookings at i-tap ang Message owner o Message borrower para magsimula ng usapan.",
    openBookings: "Buksan ang My Bookings",
    owner: "Owner",
    borrower: "Borrower",
    youPrefix: "Ikaw: ",
    noMessages: (name) => `Wala pang mensahe — batiin si ${name}.`,
    newConversation: "Bagong usapan",
    openChat: "Buksan ang chat ›",
    autoNote: "Auto-update. May notification din kapag may bagong mensahe.",
    unreadA11y: (n) => `${n} unread`,
    statusLabels: {
      PENDING: "Pending",
      APPROVED: "Approved",
      DECLINED: "Declined",
      CANCELLED: "Cancelled",
      IN_TRANSIT: "Padating",
      PICKED_UP: "Nakuha na",
      RETURNING: "Ibinabalik",
      RETURNED: "Naibalik",
      OVERDUE: "Overdue",
    },
  },
  tagalog: {
    eyebrow: "Inbox",
    title: "Mensahe",
    unreadSub: (n) => `May ${n} hindi pa nababasang mensahe para sa iyo.`,
    sub: "Makipag-usap sa mga owner at borrower tungkol sa pickup, delivery, at pagbabalik.",
    yourMessages: "Mga mensahe mo",
    signInBody: "Mag-log in para makita ang mga usapan sa booking at mga hindi pa nababasang mensahe.",
    goAccount: "Pumunta sa Account",
    loading: "Kinukuha ang mga usapan...",
    emptyTitle: "Wala pang usapan",
    emptyBody: "Buksan ang My Bookings at pindutin ang Message owner o Message borrower para magsimula ng usapan.",
    openBookings: "Buksan ang My Bookings",
    owner: "Owner",
    borrower: "Borrower",
    youPrefix: "Ikaw: ",
    noMessages: (name) => `Wala pang mensahe — batiin si ${name}.`,
    newConversation: "Bagong usapan",
    openChat: "Buksan ang chat ›",
    autoNote: "Kusang nag-a-update. May notification din kapag may bagong mensahe.",
    unreadA11y: (n) => `${n} hindi pa nababasa`,
    statusLabels: {
      PENDING: "Naghihintay",
      APPROVED: "Aprubado",
      DECLINED: "Tinanggihan",
      CANCELLED: "Kinansela",
      IN_TRANSIT: "Padating",
      PICKED_UP: "Nakuha na",
      RETURNING: "Ibinabalik",
      RETURNED: "Naibalik",
      OVERDUE: "Lampas na",
    },
  },
  bisaya: {
    eyebrow: "Inbox",
    title: "Mensahe",
    unreadSub: (n) => `Naay ${n} ka wala pa nabasa nga mensahe nga naghulat nimo.`,
    sub: "Isturya sa mga owner ug borrower bahin sa pickup, delivery, ug pag-uli.",
    yourMessages: "Imong mga mensahe",
    signInBody: "Mag-log in para makita ang imong mga isturya sa booking ug wala pa nabasang mensahe.",
    goAccount: "Adto sa Account",
    loading: "Gikuha ang mga isturya...",
    emptyTitle: "Wala pay isturya",
    emptyBody: "Ablihi ang My Bookings ug i-tap ang Message owner o Message borrower para magsugod og isturya.",
    openBookings: "Ablihi ang My Bookings",
    owner: "Owner",
    borrower: "Borrower",
    youPrefix: "Ikaw: ",
    noMessages: (name) => `Wala pay mensahe — bati kang ${name}.`,
    newConversation: "Bag-ong isturya",
    openChat: "Ablihi ang chat ›",
    autoNote: "Kusang mag-update. Naay notification pud kung naay bag-ong mensahe.",
    unreadA11y: (n) => `${n} wala pa nabasa`,
    statusLabels: {
      PENDING: "Nagpaabot",
      APPROVED: "Na-approve",
      DECLINED: "Gibalibaran",
      CANCELLED: "Gikansel",
      IN_TRANSIT: "Padulong",
      PICKED_UP: "Nakuha na",
      RETURNING: "Iuli na",
      RETURNED: "Nauli na",
      OVERDUE: "Lapas na",
    },
  },
  ilocano: {
    eyebrow: "Inbox",
    title: "Mensahe",
    unreadSub: (n) => `Adda ${n} a saan pay nabasa a mensahe a mangur-uray kenka.`,
    sub: "Agsarita kadagiti owner ken borrower maipapan ti pickup, delivery, ken panagsubli.",
    yourMessages: "Dagiti mensahe mo",
    signInBody: "Mag-log in tapno makita dagiti sarita iti booking ken dagiti saan pay nabasa a mensahe.",
    goAccount: "Mapan iti Account",
    loading: "Agkalkarga dagiti sarita...",
    emptyTitle: "Awan pay sarita",
    emptyBody: "Lukat ti My Bookings ket i-tap ti Message owner wenno Message borrower tapno mangrugi ti sarita.",
    openBookings: "Lukat ti My Bookings",
    owner: "Owner",
    borrower: "Borrower",
    youPrefix: "Sika: ",
    noMessages: (name) => `Awan pay mensahe — kablaaw ken ${name}.`,
    newConversation: "Baro a sarita",
    openChat: "Lukat ti chat ›",
    autoNote: "Ag-update a mismo. Adda notification no adda baro a mensahe.",
    unreadA11y: (n) => `${n} saan pay nabasa`,
    statusLabels: {
      PENDING: "Agur-uray",
      APPROVED: "Na-approve",
      DECLINED: "Na-decline",
      CANCELLED: "Na-cancel",
      IN_TRANSIT: "Agpadpadaan",
      PICKED_UP: "Naala na",
      RETURNING: "Agsubli",
      RETURNED: "Nasubli",
      OVERDUE: "Nalabas ti oras",
    },
  },
  english: {
    eyebrow: "Inbox",
    title: "Messages",
    unreadSub: (n) => `${n} unread message${n === 1 ? "" : "s"} waiting for you.`,
    sub: "Chat with owners and borrowers about pickup, delivery, and returns.",
    yourMessages: "Your messages",
    signInBody: "Log in to see your booking conversations and unread messages.",
    goAccount: "Go to Account",
    loading: "Loading conversations...",
    emptyTitle: "No conversations yet",
    emptyBody: "Open My Bookings and tap Message owner or Message borrower to start a conversation.",
    openBookings: "Open My Bookings",
    owner: "Owner",
    borrower: "Borrower",
    youPrefix: "You: ",
    noMessages: (name) => `No messages yet — say hello to ${name}.`,
    newConversation: "New conversation",
    openChat: "Open chat ›",
    autoNote: "Updates automatically. New messages also send a notification.",
    unreadA11y: (n) => `${n} unread`,
    statusLabels: {
      PENDING: "Pending",
      APPROVED: "Approved",
      DECLINED: "Declined",
      CANCELLED: "Cancelled",
      IN_TRANSIT: "In transit",
      PICKED_UP: "Picked up",
      RETURNING: "Returning",
      RETURNED: "Returned",
      OVERDUE: "Overdue",
    },
  },
};

function threadMeta(t: Copy, thread: ThreadSummary): string {
  const who = thread.role === "borrower" ? t.owner : t.borrower;
  const area = thread.other.area ? ` · ${thread.other.area}` : "";
  return `${who}: ${thread.other.name}${area}`;
}

export default function MessagesInboxScreen() {
  const { auth } = useAuth();
  const router = useRouter();
  const { threads, unreadTotal, loading, error, refresh } = useMessages();
  const lang = useLang();
  const t = COPY[lang];

  useFocusEffect(useCallback(() => { void refresh(false); }, [refresh]));

  if (!auth) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.yourMessages}</Text>
            <Text style={styles.muted}>{t.signInBody}</Text>
            <Link href="/account" asChild>
              <HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>{t.goAccount}</Text></HoverPressable>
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
          <Text style={styles.eyebrow}>{t.eyebrow}</Text>
          <Text style={styles.heroTitle}>{t.title}</Text>
          <Text style={styles.heroSub}>
            {unreadTotal > 0 ? t.unreadSub(unreadTotal) : t.sub}
          </Text>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {loading && threads.length === 0 ? <Text style={styles.muted}>{t.loading}</Text> : null}

        {!loading && threads.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.emptyTitle}</Text>
            <Text style={styles.muted}>{t.emptyBody}</Text>
            <Link href="/my-bookings" asChild>
              <HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>{t.openBookings}</Text></HoverPressable>
            </Link>
          </View>
        ) : null}

        {threads.map((thread) => (
          <HoverPressable
            key={thread.bookingId}
            onPress={() => router.push({
              pathname: "/messages-thread",
              params: { bookingId: thread.bookingId, item: thread.toolTitle, other: thread.other.name, role: thread.role },
            })}
            style={[styles.threadCard, thread.unreadCount > 0 && styles.threadCardUnread]}
            accessibilityRole="button"
            accessibilityLabel={`${thread.other.name}, ${thread.toolTitle}${thread.unreadCount > 0 ? `, ${t.unreadA11y(thread.unreadCount)}` : ""}`}
          >
            <View style={styles.threadTop}>
              <View style={styles.threadWho}>
                <Text style={styles.threadName} numberOfLines={1}>{thread.other.name}</Text>
                <Text style={styles.threadMeta} numberOfLines={1}>{threadMeta(t, thread)}</Text>
              </View>
              {thread.unreadCount > 0 ? (
                <View style={styles.unreadPill}>
                  <Text style={styles.unreadPillText}>{thread.unreadCount > 99 ? "99+" : thread.unreadCount}</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.threadItem} numberOfLines={1}>
              {thread.toolTitle} · {t.statusLabels[thread.status] ?? thread.status}
            </Text>
            <Text style={[styles.preview, thread.unreadCount > 0 && styles.previewUnread]} numberOfLines={2}>
              {thread.lastMessage
                ? `${thread.lastMessage.mine ? t.youPrefix : ""}${thread.lastMessage.body}`
                : t.noMessages(thread.other.name)}
            </Text>
            <View style={styles.threadBottom}>
              <Text style={styles.time}>
                {thread.lastMessage ? new Date(thread.lastMessage.createdAt).toLocaleString() : t.newConversation}
              </Text>
              <Text style={styles.openHint}>{t.openChat}</Text>
            </View>
          </HoverPressable>
        ))}

        <Text style={styles.autoNote}>{t.autoNote}</Text>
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
