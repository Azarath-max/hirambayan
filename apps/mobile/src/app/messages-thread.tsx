import { useCallback, useRef, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useAuth } from "../lib/auth";
import { useMessages } from "../lib/messages";
import { HoverPressable } from "../components/HoverPressable";
import { useLang, type Lang } from "../lib/lang";

type Message = { id: string; senderId: string; receiverId: string; body: string; createdAt: string };
type OtherUser = { id: string; name: string; area?: string | null };
type ThreadResponse = {
  messages?: Message[];
  other?: OtherUser;
  me?: { id: string; name: string };
  error?: { message?: string };
};

type Copy = {
  headerTitle: string;
  bookingMessages: string;
  signInBody: string;
  goAccount: string;
  missingBooking: string;
  openMessages: string;
  fallbackItem: string;
  fallbackOther: string;
  withPerson: (name: string) => string;
  safetyTitle: string;
  safetyBody: string;
  replyTo: (name: string) => string;
  ask: (name: string) => string;
  hintOwner: string;
  hintBorrower: string;
  loading: string;
  empty: string;
  placeholder: (name: string) => string;
  sending: string;
  send: string;
  myBookings: string;
  errLoad: string;
  errNetworkLoad: string;
  errTypeFirst: string;
  errSend: string;
  errNetworkSend: string;
};

const COPY: Record<Lang, Copy> = {
  taglish: {
    headerTitle: "Mensahe sa booking",
    bookingMessages: "Mensahe sa booking",
    signInBody: "Mag-log in para i-message ang ibang tao sa booking na ito.",
    goAccount: "Pumunta sa Account",
    missingBooking: "Kulang ng booking ang message link na ito. Buksan ang Mensahe o My Bookings at subukan ulit.",
    openMessages: "Buksan ang Mensahe",
    fallbackItem: "booking na ito",
    fallbackOther: "yung kausap",
    withPerson: (name) => `Kausap si ${name}`,
    safetyTitle: "Paalala sa kaligtasan",
    safetyBody: "Panatilihin sa loob ng HiramBayan ang mga chat sa booking. Huwag ibahagi ang password, OTP, o bank details. Magkita sa ligtas at public na lugar at i-check ang item bago mag-borrow.",
    replyTo: (name) => `Reply kay ${name}`,
    ask: (name) => `Tanungin si ${name}`,
    hintOwner: "Ibigay ang exact pickup address, kung sino ang hahanapin, at best pickup time para makapag-book ang borrower ng courier.",
    hintBorrower: "Itanong ang exact pickup address, kung sino ang hahanapin, at best pickup time. Dito sa chat pag-usapan ang delivery at bayaran.",
    loading: "Kinukuha ang mga mensahe...",
    empty: "Wala pang mensahe. Simulan ang usapan sa baba.",
    placeholder: (name) => `I-message si ${name}...`,
    sending: "Ipinapadala...",
    send: "Ipadala ang mensahe",
    myBookings: "My Bookings",
    errLoad: "Hindi makuha ang mga mensahe.",
    errNetworkLoad: "May network error habang kinukuha ang mga mensahe.",
    errTypeFirst: "Mag-type muna ng mensahe.",
    errSend: "Hindi maipadala ang mensahe.",
    errNetworkSend: "May network error habang ipinapadala ang mensahe.",
  },
  tagalog: {
    headerTitle: "Mensahe sa booking",
    bookingMessages: "Mensahe sa booking",
    signInBody: "Mag-log in para i-message ang ibang tao sa booking na ito.",
    goAccount: "Pumunta sa Account",
    missingBooking: "Kulang ng booking ang link ng mensaheng ito. Buksan ang Mensahe o My Bookings at subukan ulit.",
    openMessages: "Buksan ang Mensahe",
    fallbackItem: "booking na ito",
    fallbackOther: "yung kausap",
    withPerson: (name) => `Kausap si ${name}`,
    safetyTitle: "Paalala sa kaligtasan",
    safetyBody: "Panatilihin sa loob ng HiramBayan ang mga usapan sa booking. Huwag ibigay ang password, OTP, o detalye ng bank account. Magkita sa ligtas at pampublikong lugar at suriin ang item bago humiram.",
    replyTo: (name) => `Sagutin si ${name}`,
    ask: (name) => `Tanungin si ${name}`,
    hintOwner: "Ibigay ang eksaktong pickup address, kung sino ang kausapin, at pinakamagandang oras ng pickup para makapag-book ang borrower ng courier.",
    hintBorrower: "Itanong ang eksaktong pickup address, kung sino ang kausapin, at pinakamagandang oras ng pickup. Dito sa chat pag-usapan ang delivery at bayad.",
    loading: "Kinukuha ang mga mensahe...",
    empty: "Wala pang mensahe. Simulan ang usapan sa ibaba.",
    placeholder: (name) => `Mensahehan si ${name}...`,
    sending: "Ipinapadala...",
    send: "Ipadala ang mensahe",
    myBookings: "Mga Booking Ko",
    errLoad: "Hindi makuha ang mga mensahe.",
    errNetworkLoad: "May network error habang kinukuha ang mga mensahe.",
    errTypeFirst: "Mag-type muna ng mensahe.",
    errSend: "Hindi maipadala ang mensahe.",
    errNetworkSend: "May network error habang ipinapadala ang mensahe.",
  },
  bisaya: {
    headerTitle: "Mensahe sa booking",
    bookingMessages: "Mensahe sa booking",
    signInBody: "Mag-log in para i-message ang laing tawo sa booking nga ito.",
    goAccount: "Adto sa Account",
    missingBooking: "Kulang og booking ang link sa mensahe. Ablihi ang Mensahe o My Bookings ug sulayi pag-usab.",
    openMessages: "Ablihi ang Mensahe",
    fallbackItem: "kini nga booking",
    fallbackOther: "ang kaistorya",
    withPerson: (name) => `Kaistorya si ${name}`,
    safetyTitle: "Pahinumdom sa kaluwasan",
    safetyBody: "Tipigi sa sulod sa HiramBayan ang mga chat sa booking. Ayaw ihatag ang password, OTP, o bank details. Magkita sa luwas ug publikong lugar ug susiha ang item bago mag-hulam.",
    replyTo: (name) => `Tubaya si ${name}`,
    ask: (name) => `Pangutan-a si ${name}`,
    hintOwner: "Ihatag ang eksaktong pickup address, kinsa ang pangitaon, ug pinakamaayo nga oras sa pickup para makabook ang borrower og courier.",
    hintBorrower: "Pangutan-a ang eksaktong pickup address, kinsa ang pangitaon, ug pinakamaayo nga oras sa pickup. Sa chat lang pag-sabutan ang delivery ug bayad.",
    loading: "Gikuha ang mga mensahe...",
    empty: "Wala pay mensahe. Sugdi ang isturya sa ubos.",
    placeholder: (name) => `Mensahehi si ${name}...`,
    sending: "Ginapadala...",
    send: "Ipadala ang mensahe",
    myBookings: "Akong mga Booking",
    errLoad: "Dili makuha ang mga mensahe.",
    errNetworkLoad: "Naay network error samtang gikuha ang mga mensahe.",
    errTypeFirst: "Mag-type una og mensahe.",
    errSend: "Dili maipadala ang mensahe.",
    errNetworkSend: "Naay network error samtang ginapadala ang mensahe.",
  },
  ilocano: {
    headerTitle: "Mensahe iti booking",
    bookingMessages: "Mensahe iti booking",
    signInBody: "Mag-log in tapno ma-mensahe ti sabali a tao iti daytoy a booking.",
    goAccount: "Mapan iti Account",
    missingBooking: "Awan booking iti daytoy a message link. Lukat ti Mensahe wenno My Bookings ket subukan ulit.",
    openMessages: "Lukat ti Mensahe",
    fallbackItem: "daytoy a booking",
    fallbackOther: "ti kausap",
    withPerson: (name) => `Agkasarita ken ${name}`,
    safetyTitle: "Paalala para iti kaligtasan",
    safetyBody: "Taginayonen iti uneg ti HiramBayan dagiti chat iti booking. Saan nga ibahagi dagiti password, OTP, wenno bank details. Agkikita iti natalged ken pampubliko a lugar ket usisaen ti item bago agbulod.",
    replyTo: (name) => `Sungbatan ni ${name}`,
    ask: (name) => `Saludsoden ni ${name}`,
    hintOwner: "Ipaam-ammo ti eksakto a pickup address, no sino ti saludsoden, ken ti kasayaatan a pickup time tapno makabook ti borrower ti courier.",
    hintBorrower: "Saludsoden ti eksakto a pickup address, no sino ti saludsoden, ken ti kasayaatan a pickup time. Ditoy laeng iti chat pagtungtungan ti delivery ken bayad.",
    loading: "Agkalkarga dagiti mensahe...",
    empty: "Awan pay mensahe. Rugiam ti sarita iti baba.",
    placeholder: (name) => `Ag-mensahe ken ${name}...`,
    sending: "Agipatulod...",
    send: "Ipatulod ti mensahe",
    myBookings: "Dagiti Booking ko",
    errLoad: "Saan a maala dagiti mensahe.",
    errNetworkLoad: "Adda network error bayat a maala dagiti mensahe.",
    errTypeFirst: "Ag-type umuna ti mensahe.",
    errSend: "Saan a maipatulod ti mensahe.",
    errNetworkSend: "Adda network error bayat a maipatulod ti mensahe.",
  },
  english: {
    headerTitle: "Booking messages",
    bookingMessages: "Booking messages",
    signInBody: "Log in to message the other person in this booking.",
    goAccount: "Go to Account",
    missingBooking: "This message link is missing a booking. Open Messages or My Bookings and try again.",
    openMessages: "Open Messages",
    fallbackItem: "this booking",
    fallbackOther: "the other person",
    withPerson: (name) => `With ${name}`,
    safetyTitle: "Safety reminder",
    safetyBody: "Keep booking chats inside HiramBayan. Never share passwords, OTPs, or bank details. Meet in a safe public place and inspect the item before borrowing.",
    replyTo: (name) => `Reply to ${name}`,
    ask: (name) => `Ask ${name}`,
    hintOwner: "Share the exact pickup address, who to ask for, and the best pickup time so the borrower can book the courier.",
    hintBorrower: "Ask for the exact pickup address, who to ask for, and the best pickup time. Keep delivery and payment arrangements inside this chat.",
    loading: "Loading messages...",
    empty: "No messages yet. Start the conversation below.",
    placeholder: (name) => `Message ${name}...`,
    sending: "Sending...",
    send: "Send message",
    myBookings: "My Bookings",
    errLoad: "Could not load messages.",
    errNetworkLoad: "Network error while loading messages.",
    errTypeFirst: "Type a message first.",
    errSend: "Could not send message.",
    errNetworkSend: "Network error while sending message.",
  },
};

function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default function MessageThreadScreen() {
  const { auth, authFetch } = useAuth();
  const { refresh } = useMessages();
  const params = useLocalSearchParams<{ bookingId?: string; item?: string; other?: string; role?: string }>();
  const bookingId = param(params.bookingId);
  const otherParam = param(params.other).trim();
  const role = param(params.role);
  const latestMessageId = useRef("");
  const lang = useLang();
  const t = COPY[lang];
  const itemTitle = param(params.item).trim() || t.fallbackItem;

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
        setError(data.error?.message ?? t.errLoad);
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
      if (!quiet) setError(t.errNetworkLoad);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [auth, authFetch, bookingId, refresh, t]);

  useFocusEffect(useCallback(() => {
    void load();
    const timer = setInterval(() => { void load(true); }, 6000);
    return () => clearInterval(timer);
  }, [load]));

  async function send() {
    if (busy || !auth || !bookingId) return;
    const body = text.trim();
    if (!body) { setError(t.errTypeFirst); return; }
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
        setError(data.error?.message ?? t.errSend);
        return;
      }
      setText("");
      await load(true);
    } catch {
      setError(t.errNetworkSend);
    } finally {
      setBusy(false);
    }
  }

  if (!auth) {
    return (
      <SafeAreaView style={styles.safe}>
        <Stack.Screen options={{ title: t.headerTitle }} />
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.bookingMessages}</Text>
            <Text style={styles.muted}>{t.signInBody}</Text>
            <Link href="/account" asChild><HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>{t.goAccount}</Text></HoverPressable></Link>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!bookingId) {
    return (
      <SafeAreaView style={styles.safe}>
        <Stack.Screen options={{ title: t.headerTitle }} />
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.bookingMessages}</Text>
            <Text style={styles.muted}>{t.missingBooking}</Text>
            <Link href="/messages" asChild><HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>{t.openMessages}</Text></HoverPressable></Link>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const otherName = other?.name ?? (otherParam || t.fallbackOther);
  const otherMeta = other?.area ? ` · ${other.area}` : "";

  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen options={{ title: t.headerTitle }} />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{t.bookingMessages}</Text>
          <Text style={styles.heroTitle}>{itemTitle}</Text>
          <Text style={styles.heroSub}>{t.withPerson(otherName)}{otherMeta}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.precaution}>
            <Text style={styles.precautionTitle}>{t.safetyTitle}</Text>
            <Text style={styles.precautionText}>{t.safetyBody}</Text>
          </View>
          <Text style={styles.sectionTitle}>
            {role === "owner" ? t.replyTo(otherName) : t.ask(otherName)}
          </Text>
          <Text style={styles.hint}>
            {role === "owner" ? t.hintOwner : t.hintBorrower}
          </Text>

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {loading && messages.length === 0 ? <Text style={styles.muted}>{t.loading}</Text> : null}
          {!loading && messages.length === 0 ? (
            <Text style={styles.empty}>{t.empty}</Text>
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
            placeholder={t.placeholder(otherName)}
            maxLength={1000}
            multiline
          />
          <View style={styles.actions}>
            <HoverPressable style={styles.primaryButton} onPress={() => void send()} disabled={busy}>
              <Text style={styles.primaryButtonText}>{busy ? t.sending : t.send}</Text>
            </HoverPressable>
            <Link href="/my-bookings" asChild>
              <HoverPressable style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>{t.myBookings}</Text></HoverPressable>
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
