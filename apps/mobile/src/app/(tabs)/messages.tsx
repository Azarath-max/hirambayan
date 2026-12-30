import { useCallback } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link, useFocusEffect, useRouter } from "expo-router";
import { useAuth } from "../../lib/auth";
import { useMessages } from "../../lib/messages";
import { HoverPressable } from "../../components/HoverPressable";
import { useLang, type Lang } from "../../lib/lang";

type Copy = {
  eyebrow: string;
  title: string;
  unreadSub: (n: number) => string;
  sub: string;
  yourUpdates: string;
  signInBody: string;
  goAccount: string;
  loading: string;
  loadError: string;
  emptyTitle: string;
  emptyBody: string;
  openBookings: string;
  owner: string;
  borrower: string;
  newBadge: string;
  openDetails: string;
  autoNote: string;
  unreadA11y: (n: number) => string;
  changeNoteLabel: string;
  typeLabels: Record<string, string>;
  typeBodies: Record<string, string>;
  statusLabels: Record<string, string>;
};

const COPY: Record<Lang, Copy> = {
  taglish: {
    eyebrow: "Handoff updates",
    title: "Mensahe",
    unreadSub: (n) => `${n} bagong handoff update ang naghihintay sa iyo.`,
    sub: "Dito makikita ang handoff updates: kung may ipinadalang details ang lender, kung kinumpirma ito ng borrower, o kung may hininging pagbabago.",
    yourUpdates: "Handoff updates mo",
    signInBody: "Mag-log in para makita ang handoff updates mo.",
    goAccount: "Pumunta sa Account",
    loading: "Kinukuha ang handoff updates...",
    loadError: "Hindi ma-load ang handoff updates. Subukan ulit.",
    emptyTitle: "Wala pang handoff updates",
    emptyBody: "Buksan ang My Bookings para i-fill o i-review ang handoff details ng approved na booking.",
    openBookings: "Buksan ang My Bookings",
    owner: "Owner",
    borrower: "Borrower",
    newBadge: "Bago",
    openDetails: "Buksan ang handoff details ›",
    autoNote: "Auto-update. May notification kapag may bagong handoff update — hindi kasama ang address sa notification.",
    unreadA11y: (n) => `${n} hindi pa nababasa`,
    changeNoteLabel: "Hininging pagbabago: ",
    typeLabels: {
      FORM_SENT: "Ipinadala ang handoff details",
      FORM_UPDATED: "In-update ang handoff details",
      CONFIRMED: "Kinumpirma ang handoff",
      CHANGE_REQUESTED: "Hiningi ang pagbabago",
    },
    typeBodies: {
      FORM_SENT: "Tingnan ang handoff details at i-confirm kung OK.",
      FORM_UPDATED: "In-update ang handoff details. Tingnan at i-confirm kung OK.",
      CONFIRMED: "Kinumpirma ng borrower ang handoff details.",
      CHANGE_REQUESTED: "Humingi ng pagbabago ang borrower sa handoff details.",
    },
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
    eyebrow: "Mga update sa handoff",
    title: "Mensahe",
    unreadSub: (n) => `May ${n} bagong handoff update para sa iyo.`,
    sub: "Dito makikita ang mga update sa handoff: kung may ipinadalang detalye ang lender, kung kinumpirma ito ng nanghiram, o kung may hiniling na pagbabago.",
    yourUpdates: "Mga update mo sa handoff",
    signInBody: "Mag-log in para makita ang mga update mo sa handoff.",
    goAccount: "Pumunta sa Account",
    loading: "Kinukuha ang mga update sa handoff...",
    loadError: "Hindi ma-load ang mga update sa handoff. Subukan muli.",
    emptyTitle: "Wala pang update sa handoff",
    emptyBody: "Buksan ang My Bookings para punan o suriin ang mga detalye ng handoff ng aprubadong booking.",
    openBookings: "Buksan ang My Bookings",
    owner: "Owner",
    borrower: "Borrower",
    newBadge: "Bago",
    openDetails: "Buksan ang detalye ng handoff ›",
    autoNote: "Kusang nag-a-update. May notification kapag may bagong update sa handoff — hindi kasama ang address sa notification.",
    unreadA11y: (n) => `${n} hindi pa nababasa`,
    changeNoteLabel: "Hiniling na pagbabago: ",
    typeLabels: {
      FORM_SENT: "Ipinadala ang mga detalye ng handoff",
      FORM_UPDATED: "Na-update ang mga detalye ng handoff",
      CONFIRMED: "Kinumpirma ang handoff",
      CHANGE_REQUESTED: "Humingi ng pagbabago",
    },
    typeBodies: {
      FORM_SENT: "Suriin ang mga detalye ng handoff at kumpirmahin kung OK.",
      FORM_UPDATED: "Na-update ang mga detalye ng handoff. Suriin at kumpirmahin kung OK.",
      CONFIRMED: "Kinumpirma ng nanghiram ang mga detalye ng handoff.",
      CHANGE_REQUESTED: "Humingi ng pagbabago ang nanghiram sa mga detalye ng handoff.",
    },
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
    eyebrow: "Mga update sa handoff",
    title: "Mensahe",
    unreadSub: (n) => `Naay ${n} ka bag-ong handoff update nga naghulat nimo.`,
    sub: "Dinhi makita ang mga update sa handoff: kung naay gipadala nga detalye ang lender, kung gikumpirma kini sa nanghulam, o kung naay gipangayo nga pagbag-o.",
    yourUpdates: "Imong mga update sa handoff",
    signInBody: "Mag-log in para makita ang imong mga update sa handoff.",
    goAccount: "Adto sa Account",
    loading: "Gikuha ang mga update sa handoff...",
    loadError: "Dili ma-load ang mga update sa handoff. Sulayi pag-usab.",
    emptyTitle: "Wala pay update sa handoff",
    emptyBody: "Ablihi ang My Bookings para pun-an o susihon ang handoff details sa approved nga booking.",
    openBookings: "Ablihi ang My Bookings",
    owner: "Owner",
    borrower: "Borrower",
    newBadge: "Bag-o",
    openDetails: "Ablihi ang handoff details ›",
    autoNote: "Kusang mag-update. Naay notification kung naay bag-ong update sa handoff — wala labot ang address sa notification.",
    unreadA11y: (n) => `${n} wala pa nabasa`,
    changeNoteLabel: "Gipangayo nga pagbag-o: ",
    typeLabels: {
      FORM_SENT: "Gipadala ang handoff details",
      FORM_UPDATED: "Gi-update ang handoff details",
      CONFIRMED: "Gikumpirma ang handoff",
      CHANGE_REQUESTED: "Nangayo og pagbag-o",
    },
    typeBodies: {
      FORM_SENT: "Susiha ang handoff details ug kumpirmaha kung OK.",
      FORM_UPDATED: "Gi-update ang handoff details. Susiha ug kumpirmaha kung OK.",
      CONFIRMED: "Gikumpirma sa nanghulam ang handoff details.",
      CHANGE_REQUESTED: "Nangayo og pagbag-o ang nanghulam sa handoff details.",
    },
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
    eyebrow: "Dagiti update ti handoff",
    title: "Mensahe",
    unreadSub: (n) => `Adda ${n} a baro a handoff update a mangur-uray kenka.`,
    sub: "Ditoy makita dagiti update ti handoff: no adda naipatulod a detalye ti lender, no nakumpirma dayta ti agbulbulod, wenno no adda nagkiddaw a panagbaliw.",
    yourUpdates: "Dagiti update mo iti handoff",
    signInBody: "Mag-log in tapno makita dagiti update mo iti handoff.",
    goAccount: "Mapan iti Account",
    loading: "Agkalkarga dagiti update ti handoff...",
    loadError: "Saan a ma-load dagiti update ti handoff. Subukan manen.",
    emptyTitle: "Awan pay update ti handoff",
    emptyBody: "Lukat ti My Bookings tapno punoen wenno kitaen dagiti handoff details ti na-approve a booking.",
    openBookings: "Lukat ti My Bookings",
    owner: "Owner",
    borrower: "Borrower",
    newBadge: "Baro",
    openDetails: "Lukat ti handoff details ›",
    autoNote: "Ag-update a mismo. Adda notification no adda baro a handoff update — awan ti address iti notification.",
    unreadA11y: (n) => `${n} saan pay nabasa`,
    changeNoteLabel: "Nagkiddaw a panagbaliw: ",
    typeLabels: {
      FORM_SENT: "Naipatulod dagiti handoff details",
      FORM_UPDATED: "Na-update dagiti handoff details",
      CONFIRMED: "Nakumpirma ti handoff",
      CHANGE_REQUESTED: "Nagkiddaw ti panagbaliw",
    },
    typeBodies: {
      FORM_SENT: "Kitaen dagiti handoff details ket kumpirmaren no OK.",
      FORM_UPDATED: "Na-update dagiti handoff details. Kitaen ken kumpirmaren no OK.",
      CONFIRMED: "Kinumpirma ti agbulbulod dagiti handoff details.",
      CHANGE_REQUESTED: "Nagkiddaw ti panagbaliw ti agbulbulod kadagiti handoff details.",
    },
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
    eyebrow: "Handoff updates",
    title: "Messages",
    unreadSub: (n) => `${n} new handoff update${n === 1 ? "" : "s"} waiting for you.`,
    sub: "See handoff updates: when the lender sends details, when the borrower confirms them, or when a change is requested.",
    yourUpdates: "Your handoff updates",
    signInBody: "Log in to see your handoff updates.",
    goAccount: "Go to Account",
    loading: "Loading handoff updates...",
    loadError: "Could not load handoff updates. Please try again.",
    emptyTitle: "No handoff updates yet",
    emptyBody: "Open My Bookings to fill in or review the handoff details for an approved booking.",
    openBookings: "Open My Bookings",
    owner: "Owner",
    borrower: "Borrower",
    newBadge: "New",
    openDetails: "Open handoff details ›",
    autoNote: "Updates automatically. New handoff updates also send a notification — never with your address.",
    unreadA11y: (n) => `${n} unread`,
    changeNoteLabel: "Requested change: ",
    typeLabels: {
      FORM_SENT: "Handoff details sent",
      FORM_UPDATED: "Handoff details updated",
      CONFIRMED: "Handoff confirmed",
      CHANGE_REQUESTED: "Change requested",
    },
    typeBodies: {
      FORM_SENT: "Review the handoff details and confirm if they are OK.",
      FORM_UPDATED: "Handoff details were updated. Review and confirm if they are OK.",
      CONFIRMED: "The borrower confirmed the handoff details.",
      CHANGE_REQUESTED: "The borrower requested a change to the handoff details.",
    },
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

export default function MessagesInboxScreen() {
  const { auth } = useAuth();
  const router = useRouter();
  const { updates, unreadTotal, loading, error, refresh } = useMessages();
  const lang = useLang();
  const t = COPY[lang];

  useFocusEffect(useCallback(() => { void refresh(false); }, [refresh]));

  const grouped = Array.from(
    updates.reduce((map, u) => {
      const key = u.bookingId;
      const arr = map.get(key) ?? [];
      arr.push(u);
      map.set(key, arr);
      return map;
    }, new Map<string, typeof updates>()).values()
  ).map((items) => {
    const sorted = [...items].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
    const latest = sorted[0];
    const unreadCount = sorted.filter((x) => !x.readAt).length;
    return { latest, items: sorted, unreadCount };
  });

  if (!auth) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.yourUpdates}</Text>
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
          <Text style={styles.heroSub}>{unreadTotal > 0 ? t.unreadSub(unreadTotal) : t.sub}</Text>
        </View>

        {error ? <Text style={styles.error}>{t.loadError}</Text> : null}
        {loading && updates.length === 0 ? <Text style={styles.muted}>{t.loading}</Text> : null}

        {!loading && grouped.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.emptyTitle}</Text>
            <Text style={styles.muted}>{t.emptyBody}</Text>
            <Link href="/my-bookings" asChild>
              <HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>{t.openBookings}</Text></HoverPressable>
            </Link>
          </View>
        ) : null}

        {grouped.map(({ latest: u, items, unreadCount }) => {
          const unread = unreadCount > 0;
          const actorRole = u.role === "borrower" ? t.owner : t.borrower;
          const logItems = [...items].sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
          return (
            <HoverPressable
              key={u.bookingId}
              onPress={() => router.push({ pathname: "/handoff", params: { bookingId: u.bookingId } })}
              style={[styles.updateCard, unread && styles.updateCardUnread]}
              accessibilityRole="button"
              accessibilityLabel={`${t.typeLabels[u.type] ?? u.type}, ${u.toolTitle}, ${u.other.name}${unread ? `, ${t.newBadge}` : ""}`}
            >
              <View style={styles.updateTop}>
                <View style={styles.updateWho}>
                  <Text style={styles.updateName} numberOfLines={1}>{u.other.name}</Text>
                  <Text style={styles.updateMeta} numberOfLines={1}>
                    {actorRole} - {u.toolTitle} - {t.statusLabels[u.status] ?? u.status}
                  </Text>
                </View>
                {unread ? (
                  <View style={styles.unreadPill}>
                    <Text style={styles.unreadPillText}>{unreadCount > 1 ? String(unreadCount) : t.newBadge}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={[styles.updateTitle, unread && styles.updateTitleUnread]} numberOfLines={2}>
                {t.typeLabels[u.type] ?? u.type}
              </Text>
              <View style={styles.logBox}>
                {logItems.map((item) => (
                  <View key={item.id} style={styles.logRow}>
                    <Text style={styles.logDot}>-</Text>
                    <View style={styles.logBody}>
                      <Text style={styles.logText}>
                        <Text style={styles.logActor}>{item.actor.name}: </Text>
                        {t.typeLabels[item.type] ?? item.type}
                      </Text>
                      {item.type === "CHANGE_REQUESTED" && item.body ? (
                        <Text style={styles.logNote} numberOfLines={2}>{t.changeNoteLabel}{item.body}</Text>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
              <View style={styles.updateBottom}>
                <Text style={styles.time}>{new Date(u.createdAt).toLocaleString()}</Text>
                <Text style={styles.openHint}>{t.openDetails}</Text>
              </View>
            </HoverPressable>
          );
        })}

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
  updateCard: { backgroundColor: "#FFFFFF", borderRadius: 16, padding: 14, gap: 6, borderWidth: 1, borderColor: "#ECDDC2" },
  updateCardUnread: { borderColor: "#F2B94B", backgroundColor: "#FFFCF4", borderWidth: 2 },
  updateTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  updateWho: { flex: 1, gap: 2 },
  updateName: { fontSize: 15, fontWeight: "900", color: "#2D241C" },
  updateMeta: { fontSize: 12, fontWeight: "700", color: "#1E5B3F" },
  unreadPill: { minWidth: 26, height: 24, paddingHorizontal: 8, borderRadius: 999, backgroundColor: "#B33A2B", alignItems: "center", justifyContent: "center" },
  unreadPillText: { color: "#FFFFFF", fontWeight: "900", fontSize: 11 },
  updateTitle: { fontSize: 14, fontWeight: "800", color: "#2D241C" },
  updateTitleUnread: { color: "#1A1A14" },
  preview: { fontSize: 13, lineHeight: 19, color: "#6A5A45" },
  logBox: { gap: 6, marginTop: 4, paddingTop: 6, borderTopWidth: 1, borderTopColor: "#F0E6D2" },
  logRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  logDot: { fontSize: 12, color: "#1E5B3F", lineHeight: 18, fontWeight: "900" },
  logBody: { flex: 1, gap: 2 },
  logText: { fontSize: 12, lineHeight: 18, color: "#4A3F31" },
  logActor: { fontWeight: "800", color: "#2D241C" },
  logNote: { fontSize: 11, lineHeight: 16, color: "#7A4A10" },
  changeNote: { fontSize: 12, lineHeight: 18, color: "#7A4A10", backgroundColor: "#FFF7E0", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 6, borderWidth: 1, borderColor: "#EBD39B" },
  updateBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 2 },
  time: { fontSize: 11, color: "#8A7A63" },
  openHint: { fontSize: 12, color: "#1E5B3F", fontWeight: "800" },
  primaryButton: { backgroundColor: "#F2B94B", paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, alignItems: "center" },
  primaryButtonText: { color: "#3D2A10", fontWeight: "900", fontSize: 14 },
  autoNote: { fontSize: 11, color: "#8A7A63", textAlign: "center", marginTop: 4 },
});
