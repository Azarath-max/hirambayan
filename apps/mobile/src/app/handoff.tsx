import { useCallback, useRef, useState } from "react";
import { Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useAuth } from "../lib/auth";
import { useMessages } from "../lib/messages";
import { HoverPressable } from "../components/HoverPressable";
import { useLang, type Lang } from "../lib/lang";

type HandoffDetails = {
  contactPerson?: string;
  contactNumber?: string;
  instructions?: string;
  pickupAddress?: string;
  pickupDate?: string;
  pickupTime?: string;
  dropoffAddress?: string;
  fee?: string;
  meetupPlace?: string;
  meetupDate?: string;
  meetupTime?: string;
  fare?: string;
};

type HandoffBooking = {
  id: string;
  status: string;
  role: "borrower" | "owner";
  toolTitle: string;
  other: { id: string; name: string; area?: string | null };
  handoffMethod: string;
  deliveryPlan: string | null;
  handoffNote: string | null;
  handoffDetails: HandoffDetails | null;
  handoffDetailsStatus: string;
  handoffDetailsFilledAt: string | null;
  handoffDetailsConfirmedAt: string | null;
  handoffDetailsChangeNote: string | null;
};

type HandoffHistoryItem = {
  id: string;
  type: string;
  body: string | null;
  createdAt: string;
  actor: { id: string; name: string };
};

type Variant = "PICKUP" | "MEETUP" | "BORROWER_COURIER" | "OWNER_DELIVERY" | "MEET_HALFWAY";
type FieldKey =
  | "contactPerson" | "contactNumber" | "instructions"
  | "pickupAddress" | "pickupDate" | "pickupTime"
  | "dropoffAddress" | "fee"
  | "meetupPlace" | "meetupDate" | "meetupTime" | "fare";

type FormState = Record<FieldKey, string>;

const EMPTY_FORM: FormState = {
  contactPerson: "", contactNumber: "", instructions: "",
  pickupAddress: "", pickupDate: "", pickupTime: "",
  dropoffAddress: "", fee: "",
  meetupPlace: "", meetupDate: "", meetupTime: "", fare: "",
};

type FieldDef = { key: FieldKey; required?: boolean; multiline?: boolean };

const PICKUP_FIELDS: FieldDef[] = [
  { key: "contactPerson", required: true },
  { key: "contactNumber" },
  { key: "pickupAddress", required: true },
  { key: "pickupDate", required: true },
  { key: "pickupTime", required: true },
  { key: "instructions", multiline: true },
];

const MEETUP_FIELDS: FieldDef[] = [
  { key: "contactPerson", required: true },
  { key: "contactNumber" },
  { key: "meetupPlace", required: true },
  { key: "meetupDate", required: true },
  { key: "meetupTime", required: true },
  { key: "instructions", multiline: true },
];

const VARIANT_FIELDS: Record<Variant, FieldDef[]> = {
  PICKUP: PICKUP_FIELDS,
  BORROWER_COURIER: PICKUP_FIELDS,
  MEETUP: MEETUP_FIELDS,
  MEET_HALFWAY: [
    { key: "contactPerson", required: true },
    { key: "contactNumber" },
    { key: "meetupPlace", required: true },
    { key: "meetupDate", required: true },
    { key: "meetupTime", required: true },
    { key: "fare" },
    { key: "instructions", multiline: true },
  ],
  OWNER_DELIVERY: [
    { key: "contactPerson", required: true },
    { key: "contactNumber" },
    { key: "pickupAddress", required: true },
    { key: "pickupDate", required: true },
    { key: "pickupTime", required: true },
    { key: "dropoffAddress", required: true },
    { key: "fee" },
    { key: "instructions", multiline: true },
  ],
};

const DATE_KEYS = new Set<FieldKey>(["pickupDate", "meetupDate"]);
const TIME_KEYS = new Set<FieldKey>(["pickupTime", "meetupTime"]);

type TimeParts = { h: number; m: number; ap: "AM" | "PM" };
type TimeWindow = { from: TimeParts; to: TimeParts };

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
const MINUTES = [0, 15, 30, 45] as const;

function fmtTime(t: TimeParts): string {
  return `${t.h}:${pad2(t.m)} ${t.ap}`;
}
function parseTimePart(s: string): TimeParts | null {
  const m = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(s.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const mm = Number(m[2]);
  const ap = m[3].toUpperCase() as "AM" | "PM";
  if (h < 1 || h > 12 || !MINUTES.includes(mm as (typeof MINUTES)[number])) {
    // allow any minute 0-59
    if (h < 1 || h > 12 || mm < 0 || mm > 59) return null;
  }
  return { h, m: mm, ap };
}
function parseTimeWindow(v: string): TimeWindow | null {
  const parts = v.split("-").map((p) => p.trim());
  if (parts.length !== 2) return null;
  const from = parseTimePart(parts[0]);
  const to = parseTimePart(parts[1]);
  if (!from || !to) return null;
  return { from, to };
}
function fmtTimeWindow(w: TimeWindow): string {
  return `${fmtTime(w.from)} - ${fmtTime(w.to)}`;
}

function pad2(n: number) {
  return String(n).padStart(2, "0");
}
function toDateStr(y: number, m: number, d: number) {
  return `${y}-${pad2(m + 1)}-${pad2(d)}`;
}
function parseDateStr(v: string): { y: number; m: number; d: number } | null {
  const m = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(v.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]) - 1;
  const d = Number(m[3]);
  const dt = new Date(y, mo, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== mo || dt.getDate() !== d) return null;
  return { y, m: mo, d };
}

function CalendarModal({
  visible,
  value,
  onSelect,
  onClose,
  title,
  cal,
}: {
  visible: boolean;
  value: string;
  onSelect: (value: string) => void;
  onClose: () => void;
  title: string;
  cal: CalCopy;
}) {
  const today = new Date();
  const parsed = parseDateStr(value);
  const [viewYear, setViewYear] = useState<number>(parsed?.y ?? today.getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(parsed?.m ?? today.getMonth());

  const first = new Date(viewYear, viewMonth, 1);
  const startDow = first.getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < startDow; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  function prevMonth() {
    const d = new Date(viewYear, viewMonth - 1, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }
  function nextMonth() {
    const d = new Date(viewYear, viewMonth + 1, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }

  const selected = parseDateStr(value);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.calBackdrop} onPress={onClose}>
        <Pressable style={styles.calCard} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.calTitle}>{title}</Text>
          <View style={styles.calHeader}>
            <Pressable onPress={prevMonth} style={styles.calNavBtn} accessibilityRole="button" accessibilityLabel={cal.prevMonth}>
              <Text style={styles.calNavText}>‹</Text>
            </Pressable>
            <Text style={styles.calMonth}>{cal.months[viewMonth]} {viewYear}</Text>
            <Pressable onPress={nextMonth} style={styles.calNavBtn} accessibilityRole="button" accessibilityLabel={cal.nextMonth}>
              <Text style={styles.calNavText}>›</Text>
            </Pressable>
          </View>
          <View style={styles.calWeekRow}>
            {cal.weekdays.map((w) => (
              <Text key={w} style={styles.calWeekCell}>{w}</Text>
            ))}
          </View>
          <View style={styles.calGrid}>
            {cells.map((day, idx) => {
              if (day == null) return <View key={`e-${idx}`} style={styles.calCell} />;
              const isSelected = selected?.y === viewYear && selected?.m === viewMonth && selected?.d === day;
              const isToday = today.getFullYear() === viewYear && today.getMonth() === viewMonth && today.getDate() === day;
              return (
                <Pressable
                  key={`d-${day}`}
                  style={[styles.calCell, isSelected && styles.calCellSelected, !isSelected && isToday && styles.calCellToday]}
                  onPress={() => onSelect(toDateStr(viewYear, viewMonth, day))}
                  accessibilityRole="button"
                  accessibilityLabel={`Select ${toDateStr(viewYear, viewMonth, day)}`}
                >
                  <Text style={[styles.calCellText, isSelected && styles.calCellTextSelected]}>{day}</Text>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.calActions}>
            <Pressable onPress={() => onSelect("")} style={styles.calActionBtn} accessibilityRole="button">
              <Text style={styles.calActionText}>{cal.clear}</Text>
            </Pressable>
            <Pressable onPress={onClose} style={styles.calActionBtn} accessibilityRole="button">
              <Text style={styles.calActionText}>{cal.cancel}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

type TimeCopy = { chooseTime: string; from: string; to: string; ok: string; clear: string; cancel: string; hour: string; minute: string; ampm: string; };

const TIME_COPY: Record<Lang, TimeCopy> = {
  taglish: { chooseTime: "Pumili ng oras", from: "Mula", to: "Hanggang", ok: "OK", clear: "I-clear", cancel: "Cancel", hour: "Oras", minute: "Minuto", ampm: "AM/PM" },
  tagalog: { chooseTime: "Pumili ng oras", from: "Mula", to: "Hanggang", ok: "OK", clear: "I-clear", cancel: "Kanselahin", hour: "Oras", minute: "Minuto", ampm: "AM/PM" },
  bisaya: { chooseTime: "Pilia ang oras", from: "Gikan", to: "Hangtod", ok: "OK", clear: "I-clear", cancel: "Cancel", hour: "Oras", minute: "Minuto", ampm: "AM/PM" },
  ilocano: { chooseTime: "Agpili ti oras", from: "Manipud", to: "Agingga", ok: "OK", clear: "I-clear", cancel: "Cancel", hour: "Oras", minute: "Minuto", ampm: "AM/PM" },
  english: { chooseTime: "Choose time", from: "From", to: "To", ok: "OK", clear: "Clear", cancel: "Cancel", hour: "Hour", minute: "Minute", ampm: "AM/PM" },
};

function stepHour(h: number, dir: 1 | -1): number {
  const idx = HOURS.indexOf(h as (typeof HOURS)[number]);
  const safe = idx === -1 ? 0 : idx;
  return HOURS[(safe + dir + HOURS.length) % HOURS.length];
}
function stepMinute(m: number, dir: 1 | -1): number {
  const idx = MINUTES.indexOf(m as (typeof MINUTES)[number]);
  const safe = idx === -1 ? 0 : idx;
  return MINUTES[(safe + dir + MINUTES.length) % MINUTES.length];
}
function toggleAmPm(ap: "AM" | "PM"): "AM" | "PM" { return ap === "AM" ? "PM" : "AM"; }

function TimePartPicker({ label, value, onChange, copy }: { label: string; value: TimeParts; onChange: (v: TimeParts) => void; copy: TimeCopy }) {
  return (
    <View style={styles.timePart}>
      <Text style={styles.timePartLabel}>{label}</Text>
      <View style={styles.timeRow}>
        <View style={styles.timeCol}>
          <Text style={styles.timeColLabel}>{copy.hour}</Text>
          <Pressable style={styles.timeBtn} onPress={() => onChange({ ...value, h: stepHour(value.h, 1) })} accessibilityRole="button"><Text style={styles.timeBtnText}>▲</Text></Pressable>
          <Text style={styles.timeValue}>{value.h}</Text>
          <Pressable style={styles.timeBtn} onPress={() => onChange({ ...value, h: stepHour(value.h, -1) })} accessibilityRole="button"><Text style={styles.timeBtnText}>▼</Text></Pressable>
        </View>
        <Text style={styles.timeSep}>:</Text>
        <View style={styles.timeCol}>
          <Text style={styles.timeColLabel}>{copy.minute}</Text>
          <Pressable style={styles.timeBtn} onPress={() => onChange({ ...value, m: stepMinute(value.m, 1) })} accessibilityRole="button"><Text style={styles.timeBtnText}>▲</Text></Pressable>
          <Text style={styles.timeValue}>{pad2(value.m)}</Text>
          <Pressable style={styles.timeBtn} onPress={() => onChange({ ...value, m: stepMinute(value.m, -1) })} accessibilityRole="button"><Text style={styles.timeBtnText}>▼</Text></Pressable>
        </View>
        <View style={styles.timeCol}>
          <Text style={styles.timeColLabel}>{copy.ampm}</Text>
          <Pressable style={styles.timeBtn} onPress={() => onChange({ ...value, ap: toggleAmPm(value.ap) })} accessibilityRole="button"><Text style={styles.timeBtnText}>▲</Text></Pressable>
          <Text style={styles.timeValue}>{value.ap}</Text>
          <Pressable style={styles.timeBtn} onPress={() => onChange({ ...value, ap: toggleAmPm(value.ap) })} accessibilityRole="button"><Text style={styles.timeBtnText}>▼</Text></Pressable>
        </View>
      </View>
    </View>
  );
}

function TimeWindowModal({
  visible,
  value,
  onSelect,
  onClose,
  title,
  copy,
}: {
  visible: boolean;
  value: string;
  onSelect: (value: string) => void;
  onClose: () => void;
  title: string;
  copy: TimeCopy;
}) {
  const parsed = parseTimeWindow(value);
  const [from, setFrom] = useState<TimeParts>(parsed?.from ?? { h: 9, m: 0, ap: "AM" });
  const [to, setTo] = useState<TimeParts>(parsed?.to ?? { h: 5, m: 0, ap: "PM" });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.calBackdrop} onPress={onClose}>
        <Pressable style={styles.calCard} onPress={(e) => e.stopPropagation()}>
          <Text style={styles.calTitle}>{title}</Text>
          <TimePartPicker label={copy.from} value={from} onChange={setFrom} copy={copy} />
          <View style={styles.timeDivider} />
          <TimePartPicker label={copy.to} value={to} onChange={setTo} copy={copy} />
          <View style={styles.calActions}>
            <Pressable onPress={() => onSelect("")} style={styles.calActionBtn} accessibilityRole="button">
              <Text style={styles.calActionText}>{copy.clear}</Text>
            </Pressable>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Pressable onPress={onClose} style={styles.calActionBtn} accessibilityRole="button">
                <Text style={styles.calActionText}>{copy.cancel}</Text>
              </Pressable>
              <Pressable onPress={() => onSelect(fmtTimeWindow({ from, to }))} style={[styles.calActionBtn, styles.timeOkBtn]} accessibilityRole="button">
                <Text style={[styles.calActionText, styles.timeOkText]}>{copy.ok}</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function variantOf(booking: { handoffMethod: string; deliveryPlan: string | null }): Variant {
  if (booking.handoffMethod === "PICKUP") return "PICKUP";
  if (booking.handoffMethod === "MEETUP") return "MEETUP";
  if (booking.deliveryPlan === "OWNER_DELIVERY") return "OWNER_DELIVERY";
  if (booking.deliveryPlan === "MEET_HALFWAY") return "MEET_HALFWAY";
  return "BORROWER_COURIER";
}

function formFromDetails(details: HandoffDetails | null): FormState {
  const out: FormState = { ...EMPTY_FORM };
  if (!details) return out;
  (Object.keys(EMPTY_FORM) as FieldKey[]).forEach((key) => {
    const value = details[key];
    if (typeof value === "string") out[key] = value;
  });
  if (out.instructions) out.instructions = stripPrevUpdateNote(out.instructions);
  return out;
}

const SYS_NOTE_RE = /^(Edited|What changed|Changed|Binago ng system|Giilisan sa system|Binaliwan ti system):\s*/i;

function cleanSystemNote(note: string): string {
  // Remove falsely-included instruction field labels from older bad saved notes.
  return note
    .replace(/,\s*(Notes or instructions \(optional\)|Mga note o instructions \(optional\)|Mga tala o instruksyon \(opsyonal\)|Mga nota o instruksyon \(opsyonal\)|Dagiti nota wenno instruksion \(opsional\))\.?$/i, "")
    .trim();
}

function extractSystemNote(value: string): { note: string | null; rest: string } {
  const trimmed = value.trim();
  if (!SYS_NOTE_RE.test(trimmed)) return { note: null, rest: trimmed };
  const split = trimmed.indexOf("\n\n");
  if (split === -1) return { note: cleanSystemNote(trimmed), rest: "" };
  return { note: cleanSystemNote(trimmed.slice(0, split).trim()), rest: trimmed.slice(split + 2).trim() };
}

function stripPrevUpdateNote(value: string): string {
  return extractSystemNote(value).rest;
}

function buildChangedNote(
  prev: HandoffDetails | null,
  next: Record<string, string>,
  defs: FieldDef[],
  t: Copy,
): string | null {
  const changed: string[] = [];
  for (const def of defs) {
    const beforeRaw = (prev?.[def.key] ?? "").trim();
    const before = def.key === "instructions" ? stripPrevUpdateNote(beforeRaw) : beforeRaw;
    const after = (next[def.key] ?? "").trim();
    if (before !== after) changed.push(t.fields[def.key].label);
  }
  if (changed.length === 0) return null;
  return t.changedNote(changed);
}

type Copy = {
  headerTitle: string;
  signInBody: string;
  goAccount: string;
  missingBooking: string;
  openMessages: string;
  openBookings: string;
  loading: string;
  loadError: string;
  networkError: string;
  heroEyebrow: string;
  withPerson: (name: string) => string;
  summaryTitle: string;
  handoffMethod: string;
  handoffMethodLabels: Record<string, string>;
  deliveryPlan: string;
  deliveryPlanLabels: Record<string, string>;
  requestNote: string;
  safetyTitle: string;
  safetyBody: string;
  statusTitle: string;
  statusLabels: Record<string, string>;
  hintNoneOwner: string;
  hintNoneBorrower: string;
  hintPendingBorrower: string;
  hintPendingOwner: string;
  hintSentOwner: string;
  hintSentBorrower: string;
  hintConfirmedOwner: string;
  hintConfirmedBorrower: string;
  hintChangeOwner: string;
  hintChangeBorrower: string;
  hintClosed: string;
  changeNoteTitle: string;
  filledAt: (when: string) => string;
  confirmedAt: (when: string) => string;
  formTitleNew: string;
  formTitleUpdate: string;
  formSubtitle: string;
  resendWarning: string;
  detailsTitle: string;
  noDetailsBorrower: string;
  ownerPendingNote: string;
  saveBtn: string;
  editBtn: string;
  saving: string;
  savedOk: string;
  confirmBtn: string;
  confirming: string;
  confirmedOk: string;
  confirmAgreeTitle: string;
  confirmAgreeBody: string;
  confirmAgreeYes: string;
  confirmAgreeNo: string;
  confirmSendTitle: string;
  confirmSendBody: string;
  confirmSendYes: string;
  confirmSendNo: string;
  editDetailsBtn: string;
  historyTitle: string;
  historyBy: (name: string) => string;
  historyTypes: Record<string, string>;
  changedNote: (parts: string[]) => string;
  requestChangeBtn: string;
  cancelChangeBtn: string;
  changeNotePlaceholder: string;
  changeSubmitBtn: string;
  changeSubmitting: string;
  changeRequestedOk: string;
  waitingForUpdate: string;
  errRequired: (label: string) => string;
  errDate: string;
  errChangeNote: string;
  errSave: string;
  errConfirm: string;
  errChange: string;
  fields: Record<FieldKey, { label: string; placeholder: string }>;
};

const COPY: Record<Lang, Copy> = {
  taglish: {
    headerTitle: "Handoff details",
    signInBody: "Mag-log in para makita at ma-confirm ang handoff details ng booking.",
    goAccount: "Pumunta sa Account",
    missingBooking: "Kulang ng booking ang link na ito. Buksan ang Mensahe o My Bookings at subukan ulit.",
    openMessages: "Buksan ang Mensahe",
    openBookings: "Buksan ang My Bookings",
    loading: "Kinukuha ang handoff details...",
    loadError: "Hindi ma-load ang handoff details.",
    networkError: "May network error. Subukan ulit.",
    heroEyebrow: "Handoff form",
    withPerson: (name) => `Kasama si ${name}`,
    summaryTitle: "Buod ng booking",
    handoffMethod: "Handoff method",
    handoffMethodLabels: { MEETUP: "Meet up", PICKUP: "Pick up sa owner", DELIVERY: "Delivery" },
    deliveryPlan: "Delivery plan",
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower ang mag-book ng courier at magbabayad",
      OWNER_DELIVERY: "Owner ang mag-aayos ng delivery; magkasundo sa fee",
      MEET_HALFWAY: "Meet halfway; sagot ng borrower ang pamasahe",
    },
    requestNote: "Note mula sa request",
    safetyTitle: "Paalala sa kaligtasan",
    safetyBody: "Huwag ibahagi ang password, OTP, o bank details. Magkita sa ligtas at public na lugar at i-check ang item bago mag-borrow. Ang exact address ay makikita lang dito sa loob ng HiramBayan, hindi sa notification.",
    statusTitle: "Status ng handoff details",
    statusLabels: {
      NONE: "Hindi pa nasend",
      SENT: "Hinihintay ang confirm ng borrower",
      CONFIRMED: "Kinumpirma ng borrower",
      CHANGE_REQUESTED: "Hiningan ng pagbabago",
    },
    hintNoneOwner: "I-fill ang form sa ibaba para ma-review at ma-confirm ng borrower.",
    hintNoneBorrower: "Wala pang handoff details na ipinadala ang lender.",
    hintPendingBorrower: "Hintayin munang ma-approve ang request. Pag na-approve, ipapadala ng lender ang handoff details dito.",
    hintPendingOwner: "I-approve muna ang request sa My Bookings bago i-fill ang handoff details.",
    hintSentOwner: "Naipadala na sa borrower. Hintayin ang confirm niya o kung may hiningi siyang pagbabago.",
    hintSentBorrower: "Tingnan kung tama ang details. I-confirm kung OK, o humingi ng pagbabago.",
    hintConfirmedOwner: "Kinumpirma ng borrower ang mga detalye. Pwede mo pa i-update, pero kailangan niyang i-confirm ulit.",
    hintConfirmedBorrower: "Kinumpirma mo ang handoff details. Pwede ka pang humingi ng pagbabago kung may mali.",
    hintChangeOwner: "Humingi ng pagbabago ang borrower. I-update ang details sa ibaba at ipadala ulit.",
    hintChangeBorrower: "Hiningan mo ng pagbabago ang details. Hintayin ang update ng lender.",
    hintClosed: "Sarado na ang booking na ito, kaya view-only na lang ang handoff details.",
    changeNoteTitle: "Hininging pagbabago ng borrower",
    filledAt: (when) => `Naipadala: ${when}`,
    confirmedAt: (when) => `Kinumpirma: ${when}`,
    formTitleNew: "I-fill ang handoff details",
    formTitleUpdate: "I-edit ang handoff details",
    formSubtitle: "Ang address dito ay makikita lang ng borrower sa loob ng app.",
    resendWarning: "Kapag nag-edit ka, kailangan ulit i-confirm ng borrower ang bagong details.",
    detailsTitle: "Handoff details",
    noDetailsBorrower: "Wala pang handoff details na ipinadala ang lender.",
    ownerPendingNote: "I-approve muna ang request para makapag-fill ng handoff details.",
    saveBtn: "Ipadala ang handoff details",
    editBtn: "I-save ang edit",
    saving: "Sending...",
    savedOk: "Naipadala ang handoff details. Hintayin ang confirm ng borrower.",
    confirmBtn: "Sang-ayon ako sa mga detalye",
    confirming: "Kinukumpirma...",
    confirmedOk: "Kinumpirma mo na ang handoff details.",
    confirmAgreeTitle: "Kumpirmahin ang details",
    confirmAgreeBody: "Siguraduhin muna na tama at swak ang lahat ng detalye sa form. Kapag nag-confirm ka, ipapakita ito bilang sang-ayon ka sa napag-usapan.",
    confirmAgreeYes: "Oo, sang-ayon ako sa details",
    confirmAgreeNo: "Balikan",
    confirmSendTitle: "Ipadala ang handoff details?",
    confirmSendBody: "Makikita ng borrower ang details na ito sa loob ng app at hihingin ang kumpirmasyon niya. Siguraduhing tama bago ipadala.",
    confirmSendYes: "Oo, ipadala",
    confirmSendNo: "Balikan",
    editDetailsBtn: "I-edit ang details",
    historyTitle: "History ng proseso",
    historyBy: (name) => `ni ${name}`,
    historyTypes: {
      FORM_SENT: "Ipinadala ang handoff details",
      FORM_UPDATED: "In-update ang handoff details",
      CONFIRMED: "Kinumpirma ang handoff",
      CHANGE_REQUESTED: "Hiningi ang pagbabago",
    },
    changedNote: (parts) => `Edited: ${parts.join(", ")}`,
    requestChangeBtn: "Humingi ng pagbabago",
    cancelChangeBtn: "Cancel",
    changeNotePlaceholder: "Ano ang dapat baguhin? (hal. ibang oras o lugar)",
    changeSubmitBtn: "Ipadala ang request",
    changeSubmitting: "Sending...",
    changeRequestedOk: "Naipadala ang request mo. Hintayin ang update ng lender.",
    waitingForUpdate: "Nag-aantay ng update mula sa lender...",
    errRequired: (label) => `Kailangan ang ${label}.`,
    errDate: "Gamitin ang format na YYYY-MM-DD para sa petsa (hal. 2026-12-31).",
    errChangeNote: "Sabihin kung ano ang dapat baguhin (at least 3 characters).",
    errSave: "Hindi maipadala ang handoff details.",
    errConfirm: "Hindi ma-confirm ang handoff details.",
    errChange: "Hindi maipadala ang change request.",
    fields: {
      contactPerson: { label: "Contact person", placeholder: "Sino ang hahanapin o kausapin" },
      contactNumber: { label: "Contact number (optional)", placeholder: "hal. 09171234567" },
      pickupAddress: { label: "Pickup address", placeholder: "Exact address at landmark" },
      pickupDate: { label: "Pickup date", placeholder: "YYYY-MM-DD" },
      pickupTime: { label: "Pickup time window", placeholder: "hal. 2pm-4pm" },
      dropoffAddress: { label: "Drop-off address", placeholder: "Saan ihahatid ang item (address at landmark)" },
      fee: { label: "Delivery fee (optional)", placeholder: "hal. PHP 100 o libre" },
      meetupPlace: { label: "Meetup place", placeholder: "Ligtas at public na lugar (hal. Barangay hall)" },
      meetupDate: { label: "Meetup date", placeholder: "YYYY-MM-DD" },
      meetupTime: { label: "Meetup time", placeholder: "hal. 5pm" },
      fare: { label: "Fare share (optional)", placeholder: "hal. PHP 50" },
      instructions: { label: "Notes o instructions (optional)", placeholder: "Gate color, landmarks, paalala sa courier" },
    },
  },
  tagalog: {
    headerTitle: "Detalye ng handoff",
    signInBody: "Mag-log in para makita at kumpirmahin ang mga detalye ng handoff ng booking.",
    goAccount: "Pumunta sa Account",
    missingBooking: "Kulang ng booking ang link na ito. Buksan ang Mensahe o My Bookings at subukan muli.",
    openMessages: "Buksan ang Mensahe",
    openBookings: "Buksan ang My Bookings",
    loading: "Kinukuha ang mga detalye ng handoff...",
    loadError: "Hindi ma-load ang mga detalye ng handoff.",
    networkError: "May network error. Subukan muli.",
    heroEyebrow: "Handoff form",
    withPerson: (name) => `Kasama si ${name}`,
    summaryTitle: "Buod ng booking",
    handoffMethod: "Paraan ng handoff",
    handoffMethodLabels: { MEETUP: "Magkita", PICKUP: "Pick up sa owner", DELIVERY: "Delivery" },
    deliveryPlan: "Plano ng delivery",
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower ang mag-book ng courier at siya ang magbabayad",
      OWNER_DELIVERY: "Owner ang mag-aayos ng delivery; magkasunduan ang fee",
      MEET_HALFWAY: "Magkita sa gitna; sagot ng borrower ang pamasahe",
    },
    requestNote: "Note mula sa request",
    safetyTitle: "Paalala sa kaligtasan",
    safetyBody: "Huwag ibahagi ang password, OTP, o detalye ng bank account. Magkita sa ligtas at pampublikong lugar at suriin ang item bago humiram. Ang eksaktong address ay makikita lang dito sa loob ng HiramBayan, hindi sa notification.",
    statusTitle: "Status ng handoff details",
    statusLabels: {
      NONE: "Hindi pa naipapadala",
      SENT: "Hinihintay ang kumpirmasyon ng borrower",
      CONFIRMED: "Kinumpirma ng borrower",
      CHANGE_REQUESTED: "Humingi ng pagbabago",
    },
    hintNoneOwner: "Punan ang form sa ibaba para masuri at makumpirma ito ng borrower.",
    hintNoneBorrower: "Wala pang ipinadalang detalye ng handoff ang lender.",
    hintPendingBorrower: "Hintayin munang maaprubahan ang request. Kapag aprubado na, ipapadala ng lender ang mga detalye ng handoff dito.",
    hintPendingOwner: "Aprubahan muna ang request sa My Bookings bago punan ang mga detalye ng handoff.",
    hintSentOwner: "Ipinadala na sa borrower. Hintayin ang kumpirmasyon niya o kung may hiniling siyang pagbabago.",
    hintSentBorrower: "Suriin kung tama ang mga detalye. Kumpirmahin kung OK, o humingi ng pagbabago.",
    hintConfirmedOwner: "Kinumpirma ng borrower ang mga detalye. Pwede mo pang i-update, pero kailangan niyang kumpirmahin muli.",
    hintConfirmedBorrower: "Kinumpirma mo ang mga detalye ng handoff. Pwede ka pang humingi ng pagbabago kung may mali.",
    hintChangeOwner: "Humingi ng pagbabago ang borrower. I-update ang mga detalye sa ibaba at ipadala muli.",
    hintChangeBorrower: "Humingi ka ng pagbabago sa mga detalye. Hintayin ang update ng lender.",
    hintClosed: "Sarado na ang booking na ito, kaya view-only na lang ang mga detalye ng handoff.",
    changeNoteTitle: "Hiniling na pagbabago ng borrower",
    filledAt: (when) => `Naipadala: ${when}`,
    confirmedAt: (when) => `Kinumpirma: ${when}`,
    formTitleNew: "Punan ang mga detalye ng handoff",
    formTitleUpdate: "I-edit ang mga detalye ng handoff",
    formSubtitle: "Ang address dito ay makikita lang ng borrower sa loob ng app.",
    resendWarning: "Kapag nag-edit ka, kailangan ulit kumpirmahin ng borrower ang bagong detalye.",
    detailsTitle: "Mga detalye ng handoff",
    noDetailsBorrower: "Wala pang ipinadalang detalye ng handoff ang lender.",
    ownerPendingNote: "Aprubahan muna ang request para mapunan ang mga detalye ng handoff.",
    saveBtn: "Ipadala ang mga detalye ng handoff",
    editBtn: "I-save ang edit",
    saving: "Ipinapadala...",
    savedOk: "Naipadala na ang mga detalye ng handoff. Hintayin ang kumpirmasyon ng borrower.",
    confirmBtn: "Oo, tama ang mga detalye",
    confirming: "Kinukumpirma...",
    confirmedOk: "Kinumpirma mo na ang mga detalye ng handoff.",
    confirmAgreeTitle: "Kumpirmahin ang detalye",
    confirmAgreeBody: "Siguraduhing tama at sang-ayon ka sa lahat ng detalye sa form. Kapag nag-confirm ka, ibig sabihin sumasang-ayon ka sa nakasaad dito.",
    confirmAgreeYes: "Oo, sang-ayon ako sa detalye",
    confirmAgreeNo: "Bumalik",
    confirmSendTitle: "Ipadala ang mga detalye ng handoff?",
    confirmSendBody: "Makikita ng borrower ang mga detalye na ito sa loob ng app at hihingin ang kumpirmasyon niya. Siguraduhing tama bago ipadala.",
    confirmSendYes: "Oo, ipadala",
    confirmSendNo: "Bumalik",
    editDetailsBtn: "I-edit ang detalye",
    historyTitle: "Kasaysayan ng proseso",
    historyBy: (name) => `ni ${name}`,
    historyTypes: {
      FORM_SENT: "Ipinadala ang mga detalye ng handoff",
      FORM_UPDATED: "Na-update ang mga detalye ng handoff",
      CONFIRMED: "Kinumpirma ang handoff",
      CHANGE_REQUESTED: "Humingi ng pagbabago",
    },
    changedNote: (parts) => `Binago ng system: ${parts.join(", ")}.`,
    requestChangeBtn: "Humingi ng pagbabago",
    cancelChangeBtn: "Cancel",
    changeNotePlaceholder: "Ano ang dapat baguhin? (hal. ibang oras o lugar)",
    changeSubmitBtn: "Ipadala ang request",
    changeSubmitting: "Ipinapadala...",
    changeRequestedOk: "Naipadala na ang request mo. Hintayin ang update ng lender.",
    waitingForUpdate: "Naghihintay ng update mula sa lender...",
    errRequired: (label) => `Kailangan ang ${label}.`,
    errDate: "Gamitin ang format na YYYY-MM-DD para sa petsa (hal. 2026-12-31).",
    errChangeNote: "Sabihin kung ano ang dapat baguhin (at least 3 characters).",
    errSave: "Hindi maipadala ang mga detalye ng handoff.",
    errConfirm: "Hindi makumpirma ang mga detalye ng handoff.",
    errChange: "Hindi maipadala ang change request.",
    fields: {
      contactPerson: { label: "Contact person", placeholder: "Sino ang hahanapin o kausapin" },
      contactNumber: { label: "Contact number (opsyonal)", placeholder: "hal. 09171234567" },
      pickupAddress: { label: "Pickup address", placeholder: "Eksaktong address at landmark" },
      pickupDate: { label: "Petsa ng pickup", placeholder: "YYYY-MM-DD" },
      pickupTime: { label: "Oras ng pickup", placeholder: "hal. 2pm-4pm" },
      dropoffAddress: { label: "Drop-off address", placeholder: "Saan ihahatid ang item (address at landmark)" },
      fee: { label: "Bayad sa delivery (opsyonal)", placeholder: "hal. PHP 100 o libre" },
      meetupPlace: { label: "Lugar ng pagkikita", placeholder: "Ligtas at pampublikong lugar (hal. Barangay hall)" },
      meetupDate: { label: "Petsa ng pagkikita", placeholder: "YYYY-MM-DD" },
      meetupTime: { label: "Oras ng pagkikita", placeholder: "hal. 5pm" },
      fare: { label: "Bahagi sa pamasahe (opsyonal)", placeholder: "hal. PHP 50" },
      instructions: { label: "Notes o instructions (opsyonal)", placeholder: "Kulay ng gate, landmarks, paalala sa courier" },
    },
  },
  bisaya: {
    headerTitle: "Detalye sa handoff",
    signInBody: "Mag-log in para makita ug makumpirma ang handoff details sa booking.",
    goAccount: "Adto sa Account",
    missingBooking: "Kulang og booking ang link. Ablihi ang Mensahe o My Bookings ug sulayi pag-usab.",
    openMessages: "Ablihi ang Mensahe",
    openBookings: "Ablihi ang My Bookings",
    loading: "Gikuha ang handoff details...",
    loadError: "Dili ma-load ang handoff details.",
    networkError: "Naay network error. Sulayi pag-usab.",
    heroEyebrow: "Handoff form",
    withPerson: (name) => `Kauban si ${name}`,
    summaryTitle: "Sumaryo sa booking",
    handoffMethod: "Paagi sa handoff",
    handoffMethodLabels: { MEETUP: "Magkita", PICKUP: "Pick up sa owner", DELIVERY: "Delivery" },
    deliveryPlan: "Plano sa delivery",
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower ang mag-book og courier ug siya ang mobayad",
      OWNER_DELIVERY: "Owner ang mo-arrange sa delivery; magsabot sa fee",
      MEET_HALFWAY: "Magkita sa tunga; ang borrower ang mobayad sa plete",
    },
    requestNote: "Note gikan sa request",
    safetyTitle: "Pahimangno sa kaluwasan",
    safetyBody: "Ayaw ihatag ang password, OTP, o bank details. Magkita sa luwas ug publikong lugar ug susiha ang item bago mag-hulam. Ang eksaktong address makita ra dinhi sa sulod sa HiramBayan, dili sa notification.",
    statusTitle: "Status sa handoff details",
    statusLabels: {
      NONE: "Wala pa gipadala",
      SENT: "Nagpaabot sa kumpirmasyon sa borrower",
      CONFIRMED: "Gikumpirma sa borrower",
      CHANGE_REQUESTED: "Nangayo og pagbag-o",
    },
    hintNoneOwner: "Pun-a ang form sa ubos para masusi ug makumpirma kini sa borrower.",
    hintNoneBorrower: "Wala pay handoff details nga gipadala ang lender.",
    hintPendingBorrower: "Huwata una nga ma-approve ang request. Kung na-approve na, ipadala sa lender ang handoff details dinhi.",
    hintPendingOwner: "I-approve una ang request sa My Bookings bago pun-an ang handoff details.",
    hintSentOwner: "Gipadala na sa borrower. Huwata ang iyang kumpirmasyon o kung naay gipangayo nga pagbag-o.",
    hintSentBorrower: "Susiha kung tama ang mga detalye. Kumpirmaha kung OK, o pangayo og pagbag-o.",
    hintConfirmedOwner: "Gikumpirma sa borrower ang mga detalye. Pwede pa nimo i-update, pero kinahanglan niya kumpirmahon pag-usab.",
    hintConfirmedBorrower: "Gikumpirma na nimo ang handoff details. Pwede pa ka mangayo og pagbag-o kung naay mali.",
    hintChangeOwner: "Nangayo og pagbag-o ang borrower. I-update ang mga detalye sa ubos ug ipadala pag-usab.",
    hintChangeBorrower: "Nangayo ka og pagbag-o sa mga detalye. Huwata ang update sa lender.",
    hintClosed: "Sirado na kini nga booking, mao nga view-only na lang ang handoff details.",
    changeNoteTitle: "Gipangayo nga pagbag-o sa borrower",
    filledAt: (when) => `Gipadala: ${when}`,
    confirmedAt: (when) => `Gikumpirma: ${when}`,
    formTitleNew: "Pun-a ang handoff details",
    formTitleUpdate: "I-edit ang handoff details",
    formSubtitle: "Ang address dinhi makita ra sa borrower sulod sa app.",
    resendWarning: "Kung mag-edit ka, kinahanglan kumpirmahon pag-usab sa borrower ang bag-ong detalye.",
    detailsTitle: "Handoff details",
    noDetailsBorrower: "Wala pay handoff details nga gipadala ang lender.",
    ownerPendingNote: "I-approve una ang request para mapun-an ang handoff details.",
    saveBtn: "Ipadala ang handoff details",
    editBtn: "I-save ang edit",
    saving: "Ginapadala...",
    savedOk: "Gipadala na ang handoff details. Huwata ang kumpirmasyon sa borrower.",
    confirmBtn: "Mouyon ko sa mga detalye",
    confirming: "Gikumpirma...",
    confirmedOk: "Gikumpirma na nimo ang handoff details.",
    confirmAgreeTitle: "Kumpirmaha ang detalye",
    confirmAgreeBody: "Siguroha nga sakto ug mouyon ka sa tanang detalye sa form. Kung mokumpirma ka, pasabot mouyon ka sa nakasulat dinhi.",
    confirmAgreeYes: "Oo, mouyon ko sa detalye",
    confirmAgreeNo: "Balik",
    confirmSendTitle: "Ipadala ang handoff details?",
    confirmSendBody: "Makita sa borrower kini nga detalye sulod sa app ug pangutan-on siya sa kumpirmasyon. Siguroha nga sakto sa dili pa ipadala.",
    confirmSendYes: "Oo, ipadala",
    confirmSendNo: "Balik",
    editDetailsBtn: "I-edit ang detalye",
    historyTitle: "Kasaysayan sa proseso",
    historyBy: (name) => `ni ${name}`,
    historyTypes: {
      FORM_SENT: "Gipadala ang handoff details",
      FORM_UPDATED: "Gi-update ang handoff details",
      CONFIRMED: "Gikumpirma ang handoff",
      CHANGE_REQUESTED: "Nangayo og pagbag-o",
    },
    changedNote: (parts) => `Edited: ${parts.join(", ")}`,
    requestChangeBtn: "Pangayo og pagbag-o",
    cancelChangeBtn: "Cancel",
    changeNotePlaceholder: "Unsa ang dapat usbon? (hal. laing oras o lugar)",
    changeSubmitBtn: "Ipadala ang request",
    changeSubmitting: "Ginapadala...",
    changeRequestedOk: "Gipadala na ang imong request. Huwata ang update sa lender.",
    waitingForUpdate: "Nagpaabot sa update gikan sa lender...",
    errRequired: (label) => `Kinahanglan ang ${label}.`,
    errDate: "Gamita ang format nga YYYY-MM-DD para sa petsa (hal. 2026-12-31).",
    errChangeNote: "Isulti kung unsa ang dapat usbon (at least 3 characters).",
    errSave: "Dili maipadala ang handoff details.",
    errConfirm: "Dili makumpirma ang handoff details.",
    errChange: "Dili maipadala ang change request.",
    fields: {
      contactPerson: { label: "Contact person", placeholder: "Kinsa ang pangitaon o kaistoryahon" },
      contactNumber: { label: "Contact number (opsyonal)", placeholder: "hal. 09171234567" },
      pickupAddress: { label: "Pickup address", placeholder: "Eksaktong address ug landmark" },
      pickupDate: { label: "Petsa sa pickup", placeholder: "YYYY-MM-DD" },
      pickupTime: { label: "Oras sa pickup", placeholder: "hal. 2pm-4pm" },
      dropoffAddress: { label: "Drop-off address", placeholder: "Asa ihahatod ang item (address ug landmark)" },
      fee: { label: "Bayad sa delivery (opsyonal)", placeholder: "hal. PHP 100 o libre" },
      meetupPlace: { label: "Lugar sa pagkita", placeholder: "Luwas ug publikong lugar (hal. Barangay hall)" },
      meetupDate: { label: "Petsa sa pagkita", placeholder: "YYYY-MM-DD" },
      meetupTime: { label: "Oras sa pagkita", placeholder: "hal. 5pm" },
      fare: { label: "Bahin sa plete (opsyonal)", placeholder: "hal. PHP 50" },
      instructions: { label: "Notes o instructions (opsyonal)", placeholder: "Kolor sa gate, landmarks, pahinumdom sa courier" },
    },
  },
  ilocano: {
    headerTitle: "Dagiti detalye ti handoff",
    signInBody: "Mag-log in tapno makita ken makumpirma dagiti handoff details ti booking.",
    goAccount: "Mapan iti Account",
    missingBooking: "Awan booking iti daytoy a link. Lukat ti Mensahe wenno My Bookings ket subukan manen.",
    openMessages: "Lukat ti Mensahe",
    openBookings: "Lukat ti My Bookings",
    loading: "Agkalkarga dagiti handoff details...",
    loadError: "Saan a ma-load dagiti handoff details.",
    networkError: "Adda network error. Subukan manen.",
    heroEyebrow: "Handoff form",
    withPerson: (name) => `Kadua ni ${name}`,
    summaryTitle: "Buod ti booking",
    handoffMethod: "Paagi ti handoff",
    handoffMethodLabels: { MEETUP: "Agkita", PICKUP: "Pick up iti owner", DELIVERY: "Delivery" },
    deliveryPlan: "Plano ti delivery",
    deliveryPlanLabels: {
      BORROWER_COURIER: "Ti agbulod ti ag-book ti courier ken agbayad",
      OWNER_DELIVERY: "Ti owner ti mangasikaso ti delivery; agkasundua ti fee",
      MEET_HALFWAY: "Agkikita iti tengnga; ti agbulod ti agbayad ti plete",
    },
    requestNote: "Note manipud iti request",
    safetyTitle: "Paalala para iti kaligtasan",
    safetyBody: "Saan nga ibahagi dagiti password, OTP, wenno bank details. Agkikita iti natalged ken pampubliko a lugar ket usisaen ti item bago agbulod. Ti eksakto a address makita laeng ditoy uneg ti HiramBayan, saan a iti notification.",
    statusTitle: "Status dagiti handoff details",
    statusLabels: {
      NONE: "Saan pay a naipatulod",
      SENT: "Agur-uray iti kumpirmasion ti agbulbulod",
      CONFIRMED: "Kinumpirma ti agbulbulod",
      CHANGE_REQUESTED: "Nagkiddaw ti panagbaliw",
    },
    hintNoneOwner: "Punoem ti form iti baba tapno makita ken makumpirma dayta ti agbulbulod.",
    hintNoneBorrower: "Awan pay handoff details a naipatulod ti lender.",
    hintPendingBorrower: "Urayem nga ma-approve ti request. No na-approve, ipatulod ti lender dagiti handoff details ditoy.",
    hintPendingOwner: "I-approve umuna ti request iti My Bookings bago punoen dagiti handoff details.",
    hintSentOwner: "Naipatulod iti agbulbulod. Urayem ti kumpirmasionna wenno no adda nagkiddaw a panagbaliw.",
    hintSentBorrower: "Kitaen no tama dagiti detalye. Kumpirmaren no OK, wenno agkiddaw ti panagbaliw.",
    hintConfirmedOwner: "Kinumpirma ti agbulbulod dagiti detalye. Mabalin pay a ma-update, ngem masapul a kumpirmarenna manen.",
    hintConfirmedBorrower: "Kinumpirmam dagiti handoff details. Mabalin pay ti agkiddaw ti panagbaliw no adda mali.",
    hintChangeOwner: "Nagkiddaw ti panagbaliw ti agbulbulod. I-update dagiti detalye iti baba ket ipatulod manen.",
    hintChangeBorrower: "Nagkiddaw ka ti panagbaliw kadagiti detalye. Urayem ti update ti lender.",
    hintClosed: "Nakaserra daytoy a booking, isu a view-only na laeng dagiti handoff details.",
    changeNoteTitle: "Nagkiddaw a panagbaliw ti agbulbulod",
    filledAt: (when) => `Naipatulod: ${when}`,
    confirmedAt: (when) => `Nakumpirma: ${when}`,
    formTitleNew: "Punoem dagiti handoff details",
    formTitleUpdate: "I-edit dagiti handoff details",
    formSubtitle: "Ti address ditoy makita laeng ti agbulbulod iti uneg ti app.",
    resendWarning: "No ag-edit ka, masapul a kumpirmaren manen ti agbulbulod dagiti baro a detalye.",
    detailsTitle: "Dagiti handoff details",
    noDetailsBorrower: "Awan pay handoff details a naipatulod ti lender.",
    ownerPendingNote: "I-approve umuna ti request tapno mapunuan dagiti handoff details.",
    saveBtn: "Ipatulod dagiti handoff details",
    editBtn: "I-save ti edit",
    saving: "Agipatulod...",
    savedOk: "Naipatulod dagiti handoff details. Urayem ti kumpirmasion ti agbulbulod.",
    confirmBtn: "Umanamongak kadagitoy a detalye",
    confirming: "Agkumpirma...",
    confirmedOk: "Kinumpirmam dagiti handoff details.",
    confirmAgreeTitle: "Kumpirmaen dagiti detalye",
    confirmAgreeBody: "Siguraduem a husto ken umanamongka kadagiti amin a detalye iti form. No kumpirmaem, kayatna a sawen umanamongka iti naisurat ditoy.",
    confirmAgreeYes: "Wen, umanamongak kadagiti detalye",
    confirmAgreeNo: "Agsubli",
    confirmSendTitle: "Ipatulod dagiti handoff details?",
    confirmSendBody: "Makita ti agbulbulod dagitoy a detalye iti uneg ti app ken kalikaguman ti kumpirmasionna. Siguraduem a husto sakbay nga ipatulod.",
    confirmSendYes: "Wen, ipatulod",
    confirmSendNo: "Agsubli",
    editDetailsBtn: "I-edit dagiti detalye",
    historyTitle: "Pakasaritaan ti proseso",
    historyBy: (name) => `babaen ni ${name}`,
    historyTypes: {
      FORM_SENT: "Naipatulod dagiti handoff details",
      FORM_UPDATED: "Na-update dagiti handoff details",
      CONFIRMED: "Nakumpirma ti handoff",
      CHANGE_REQUESTED: "Nagkiddaw ti panagbaliw",
    },
    changedNote: (parts) => `Edited: ${parts.join(", ")}`,
    requestChangeBtn: "Agkiddaw ti panagbaliw",
    cancelChangeBtn: "Cancel",
    changeNotePlaceholder: "Ania ti masapul a balbaliwan? (hal. sabali a oras wenno lugar)",
    changeSubmitBtn: "Ipatulod ti request",
    changeSubmitting: "Agipatulod...",
    changeRequestedOk: "Naipatulod ti request mo. Urayem ti update ti lender.",
    waitingForUpdate: "Agur-uray iti update manipud iti lender...",
    errRequired: (label) => `Masapul ti ${label}.`,
    errDate: "Usaren ti format a YYYY-MM-DD para iti petsa (hal. 2026-12-31).",
    errChangeNote: "Ibaga no ania ti masapul a balbaliwan (at least 3 characters).",
    errSave: "Saan a maipatulod dagiti handoff details.",
    errConfirm: "Saan a makumpirma dagiti handoff details.",
    errChange: "Saan a maipatulod ti change request.",
    fields: {
      contactPerson: { label: "Contact person", placeholder: "Sino ti saludsoden wenno kausapen" },
      contactNumber: { label: "Contact number (opsyonal)", placeholder: "hal. 09171234567" },
      pickupAddress: { label: "Pickup address", placeholder: "Eksakto a address ken landmark" },
      pickupDate: { label: "Petsa ti pickup", placeholder: "YYYY-MM-DD" },
      pickupTime: { label: "Oras ti pickup", placeholder: "hal. 2pm-4pm" },
      dropoffAddress: { label: "Drop-off address", placeholder: "Sadino ti pagipatulodan ti item (address ken landmark)" },
      fee: { label: "Bayad ti delivery (opsyonal)", placeholder: "hal. PHP 100 wenno libre" },
      meetupPlace: { label: "Lugar ti pagkikita", placeholder: "Natalged ken pampubliko a lugar (hal. Barangay hall)" },
      meetupDate: { label: "Petsa ti pagkikita", placeholder: "YYYY-MM-DD" },
      meetupTime: { label: "Oras ti pagkikita", placeholder: "hal. 5pm" },
      fare: { label: "Bingay iti plete (opsyonal)", placeholder: "hal. PHP 50" },
      instructions: { label: "Notes wenno instructions (opsyonal)", placeholder: "Kolor ti gate, landmarks, paalala iti courier" },
    },
  },
  english: {
    headerTitle: "Handoff details",
    signInBody: "Log in to view and confirm the handoff details for this booking.",
    goAccount: "Go to Account",
    missingBooking: "This link is missing a booking. Open Messages or My Bookings and try again.",
    openMessages: "Open Messages",
    openBookings: "Open My Bookings",
    loading: "Loading handoff details...",
    loadError: "Could not load the handoff details.",
    networkError: "Network error. Please try again.",
    heroEyebrow: "Handoff form",
    withPerson: (name) => `With ${name}`,
    summaryTitle: "Booking summary",
    handoffMethod: "Handoff method",
    handoffMethodLabels: { MEETUP: "Meet up", PICKUP: "Pick up at owner", DELIVERY: "Delivery" },
    deliveryPlan: "Delivery plan",
    deliveryPlanLabels: {
      BORROWER_COURIER: "Borrower books courier and pays",
      OWNER_DELIVERY: "Owner arranges delivery; fee agreed",
      MEET_HALFWAY: "Meet halfway; borrower covers fare",
    },
    requestNote: "Note from request",
    safetyTitle: "Safety reminder",
    safetyBody: "Never share passwords, OTPs, or bank details. Meet in a safe public place and inspect the item before borrowing. The exact address is only shown here inside HiramBayan, never in notifications.",
    statusTitle: "Handoff details status",
    statusLabels: {
      NONE: "Not sent yet",
      SENT: "Waiting for borrower to confirm",
      CONFIRMED: "Confirmed by borrower",
      CHANGE_REQUESTED: "Change requested",
    },
    hintNoneOwner: "Fill in the form below so the borrower can review and confirm the details.",
    hintNoneBorrower: "The lender hasn't sent the handoff details yet.",
    hintPendingBorrower: "Wait for the request to be approved. Once approved, the lender sends the handoff details here.",
    hintPendingOwner: "Approve the request in My Bookings first, then fill in the handoff details.",
    hintSentOwner: "Sent to the borrower. Wait for their confirmation or for a change request.",
    hintSentBorrower: "Check that the details are correct. Confirm if they are OK, or request a change.",
    hintConfirmedOwner: "The borrower confirmed the details. You can still update them, but they will need to confirm again.",
    hintConfirmedBorrower: "You confirmed the handoff details. You can still request a change if something is wrong.",
    hintChangeOwner: "The borrower requested a change. Update the details below and send them again.",
    hintChangeBorrower: "You requested a change. Wait for the lender to update the details.",
    hintClosed: "This booking is closed, so the handoff details are view-only.",
    changeNoteTitle: "Borrower's change request",
    filledAt: (when) => `Sent: ${when}`,
    confirmedAt: (when) => `Confirmed: ${when}`,
    formTitleNew: "Fill in the handoff details",
    formTitleUpdate: "Edit handoff details",
    formSubtitle: "The address here is only shown to the borrower inside the app.",
    resendWarning: "If you edit the details, the borrower will need to confirm the new details again.",
    detailsTitle: "Handoff details",
    noDetailsBorrower: "The lender hasn't sent the handoff details yet.",
    ownerPendingNote: "Approve the request first to fill in the handoff details.",
    saveBtn: "Send handoff details",
    editBtn: "Save edit",
    saving: "Sending...",
    savedOk: "Handoff details sent. Waiting for the borrower to confirm.",
    confirmBtn: "I agree with these details",
    confirming: "Confirming...",
    confirmedOk: "You confirmed the handoff details.",
    confirmAgreeTitle: "Confirm handoff details",
    confirmAgreeBody: "Make sure everything in this form is correct and you agree with it. Confirming means you agree to the details shown here.",
    confirmAgreeYes: "Yes, I agree with these details",
    confirmAgreeNo: "Go back",
    confirmSendTitle: "Send handoff details?",
    confirmSendBody: "The borrower will see these details in the app and will be asked to confirm them. Make sure everything is correct before sending.",
    confirmSendYes: "Yes, send details",
    confirmSendNo: "Go back",
    editDetailsBtn: "Edit details",
    historyTitle: "Process history",
    historyBy: (name) => `by ${name}`,
    historyTypes: {
      FORM_SENT: "Handoff details sent",
      FORM_UPDATED: "Handoff details updated",
      CONFIRMED: "Handoff confirmed",
      CHANGE_REQUESTED: "Change requested",
    },
    changedNote: (parts) => `Edited: ${parts.join(", ")}`,
    requestChangeBtn: "Request a change",
    cancelChangeBtn: "Cancel",
    changeNotePlaceholder: "What should change? (e.g. different time or place)",
    changeSubmitBtn: "Send request",
    changeSubmitting: "Sending...",
    changeRequestedOk: "Request sent. Waiting for the lender to update the details.",
    waitingForUpdate: "Waiting for the lender to update...",
    errRequired: (label) => `${label} is required.`,
    errDate: "Use YYYY-MM-DD for dates (e.g. 2026-12-31).",
    errChangeNote: "Say what should change (at least 3 characters).",
    errSave: "Could not send the handoff details.",
    errConfirm: "Could not confirm the handoff details.",
    errChange: "Could not send the change request.",
    fields: {
      contactPerson: { label: "Contact person", placeholder: "Who to look for or ask for" },
      contactNumber: { label: "Contact number (optional)", placeholder: "e.g. 09171234567" },
      pickupAddress: { label: "Pickup address", placeholder: "Exact address and landmark" },
      pickupDate: { label: "Pickup date", placeholder: "YYYY-MM-DD" },
      pickupTime: { label: "Pickup time window", placeholder: "e.g. 2pm-4pm" },
      dropoffAddress: { label: "Drop-off address", placeholder: "Where to deliver the item (address and landmark)" },
      fee: { label: "Delivery fee (optional)", placeholder: "e.g. PHP 100 or free" },
      meetupPlace: { label: "Meetup place", placeholder: "Safe public place (e.g. Barangay hall)" },
      meetupDate: { label: "Meetup date", placeholder: "YYYY-MM-DD" },
      meetupTime: { label: "Meetup time", placeholder: "e.g. 5pm" },
      fare: { label: "Fare share (optional)", placeholder: "e.g. PHP 50" },
      instructions: { label: "Notes or instructions (optional)", placeholder: "Gate color, landmarks, notes for the courier" },
    },
  },
};

type CalCopy = {
  chooseDate: string;
  clear: string;
  cancel: string;
  prevMonth: string;
  nextMonth: string;
  weekdays: string[];
  months: string[];
};

const CAL: Record<Lang, CalCopy> = {
  taglish: {
    chooseDate: "Piliin ng petsa",
    clear: "Limpya",
    cancel: "Close",
    prevMonth: "Bago",
    nextMonth: "Susunod",
    weekdays: ["Linggo", "Lunes", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado"],
    months: ["Enero", "Pebrero", "Marso", "Abril", "Mayo", "Hunyo", "Hulyo", "Agosto", "Setyembre", "Oktubre", "Nobyembre", "Disyembre"],
  },
  tagalog: {
    chooseDate: "Piliin ang petsa",
    clear: "Limpya",
    cancel: "Close",
    prevMonth: "Bago",
    nextMonth: "Susunod",
    weekdays: ["Linggo", "Lunes", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado"],
    months: ["Enero", "Pebrero", "Marso", "Abril", "Mayo", "Hunyo", "Hulyo", "Agosto", "Setyembre", "Oktubre", "Nobyembre", "Disyembre"],
  },
  bisaya: {
    chooseDate: "Pili sa petsa",
    clear: "Limpyo",
    cancel: "Close",
    prevMonth: "Bago",
    nextMonth: "Sunod",
    weekdays: ["Linggo", "Lunes", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado"],
    months: ["Enero", "Pebrero", "Marso", "Abril", "Mayo", "Hunyo", "Hulyo", "Agosto", "Setyembre", "Oktubre", "Nobyembre", "Disyembre"],
  },
  ilocano: {
    chooseDate: "Pili sa petsa",
    clear: "Limpyo",
    cancel: "Close",
    prevMonth: "Bago",
    nextMonth: "Sunod",
    weekdays: ["Lunday", "Martes", "Miyerkules", "Huwebes", "Biyernes", "Sabado", "Domingo"],
    months: ["Enero", "Pebrero", "Marso", "Abril", "Mayo", "Hunyo", "Hulyo", "Agosto", "Setyembre", "Oktubre", "Nobyembre", "Disyembre"],
  },
  english: {
    chooseDate: "Choose date",
    clear: "Clear",
    cancel: "Close",
    prevMonth: "Previous month",
    nextMonth: "Next month",
    weekdays: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    months: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  },
};

function param(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function fmtWhen(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

// Editing is locked once the item is already moving/picked up/returned/closed.
const EDITABLE_STATUSES = ["APPROVED"];

function statusHint(t: Copy, b: HandoffBooking): string {
  const isOwner = b.role === "owner";
  if (b.status === "PENDING") return isOwner ? t.hintPendingOwner : t.hintPendingBorrower;
  if (!["APPROVED", "IN_TRANSIT"].includes(b.status)) return t.hintClosed;
  switch (b.handoffDetailsStatus) {
    case "SENT":
      return isOwner ? t.hintSentOwner : t.hintSentBorrower;
    case "CONFIRMED":
      return isOwner ? t.hintConfirmedOwner : t.hintConfirmedBorrower;
    case "CHANGE_REQUESTED":
      return isOwner ? t.hintChangeOwner : t.hintChangeBorrower;
    default:
      return isOwner ? t.hintNoneOwner : t.hintNoneBorrower;
  }
}

export default function HandoffScreen() {
  const { auth, authFetch } = useAuth();
  const { refresh } = useMessages();
  const params = useLocalSearchParams<{ bookingId?: string }>();
  const bookingId = param(params.bookingId);
  const lang = useLang();
  const t = COPY[lang];
  const cal = CAL[lang];
  const timeCopy = TIME_COPY[lang];

  const [booking, setBooking] = useState<HandoffBooking | null>(null);
  const [history, setHistory] = useState<HandoffHistoryItem[]>([]);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState<"" | "save" | "confirm" | "change">("");
  const [showChange, setShowChange] = useState(false);
  const [changeNote, setChangeNote] = useState("");
  const [calOpen, setCalOpen] = useState(false);
  const [calKey, setCalKey] = useState<FieldKey | null>(null);
  const [timeOpen, setTimeOpen] = useState(false);
  const [timeKey, setTimeKey] = useState<FieldKey | null>(null);
  const [confirmSend, setConfirmSend] = useState(false);
  const [confirmAgree, setConfirmAgree] = useState(false);
  const [ownerEditing, setOwnerEditing] = useState(false);
  const [fieldErr, setFieldErr] = useState<{ field: string; message: string } | null>(null);
  const formBookingRef = useRef("");

  const load = useCallback(async (quiet = false) => {
    if (!auth || !bookingId) return;
    if (!quiet) setLoading(true);
    try {
      const res = await authFetch(`/bookings/${encodeURIComponent(bookingId)}/handoff-details`);
      const data = (await res.json().catch(() => ({}))) as { booking?: HandoffBooking; history?: HandoffHistoryItem[]; error?: { message?: string } };
      if (!res.ok || !data.booking) {
        if (!quiet) setErr(t.loadError);
        return;
      }
      setBooking(data.booking);
      setHistory(data.history ?? []);
      if (formBookingRef.current !== bookingId) {
        formBookingRef.current = bookingId;
        setForm(formFromDetails(data.booking.handoffDetails));
      }
      setErr(null);
      void refresh(true);
    } catch {
      if (!quiet) setErr(t.networkError);
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [auth, authFetch, bookingId, refresh, t]);

  useFocusEffect(useCallback(() => {
    void load();
    const timer = setInterval(() => { void load(true); }, 10_000);
    return () => clearInterval(timer);
  }, [load]));

  async function saveDetails() {
    if (!booking || busy) return;
    const defs = VARIANT_FIELDS[variantOf(booking)];
    for (const def of defs) {
      if (def.required && !form[def.key].trim()) {
        setMsg(null);
        setErr(null);
        setFieldErr({ field: def.key, message: t.errRequired(t.fields[def.key].label) });
        return;
      }
    }
    for (const dateKey of ["pickupDate", "meetupDate"] as const) {
      const value = form[dateKey].trim();
      if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        setMsg(null);
        setErr(null);
        setFieldErr({ field: dateKey, message: t.errDate });
        return;
      }
    }
    const payload: Record<string, string> = {};
    for (const def of defs) {
      const value = form[def.key].trim();
      if (value) payload[def.key] = value;
    }
    if (booking.handoffDetailsStatus !== "NONE") {
      const note = buildChangedNote(booking.handoffDetails, payload, defs, t);
      const base = stripPrevUpdateNote((payload.instructions ?? "").trim());
      if (note) payload.instructions = base ? `${note}\n\n${base}` : note;
      else if (base) payload.instructions = base;
      else delete payload.instructions;
    }
    setBusy("save");
    setErr(null);
    setMsg(null);
    try {
      const res = await authFetch(`/bookings/${encodeURIComponent(booking.id)}/handoff-details`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        booking?: HandoffBooking;
        error?: { message?: string; details?: { fieldErrors?: Record<string, string[]> } };
      };
      if (!res.ok || !data.booking) {
        const fieldErrors = data.error?.details?.fieldErrors;
        const firstField = fieldErrors ? Object.values(fieldErrors).flat()[0] : undefined;
        setErr(firstField || data.error?.message || t.errSave);
        return;
      }
      setBooking(data.booking);
      setForm(formFromDetails(data.booking.handoffDetails));
      setMsg(t.savedOk);
      setFieldErr(null);
      setConfirmSend(false);
      setOwnerEditing(false);
      void load(true);
    } catch {
      setErr(t.networkError);
    } finally {
      setBusy("");
    }
  }

  async function confirmDetails() {
    if (!booking || busy) return;
    setBusy("confirm");
    setErr(null);
    setMsg(null);
    try {
      const res = await authFetch(`/bookings/${encodeURIComponent(booking.id)}/handoff-details/confirm`, { method: "POST" });
      const data = (await res.json().catch(() => ({}))) as { booking?: HandoffBooking; error?: { message?: string } };
      if (!res.ok || !data.booking) {
        setErr(data.error?.message || t.errConfirm);
        return;
      }
      setBooking(data.booking);
      setShowChange(false);
      setConfirmAgree(false);
      setMsg(t.confirmedOk);
      void load(true);
    } catch {
      setErr(t.networkError);
    } finally {
      setBusy("");
    }
  }

  async function submitChange() {
    if (!booking || busy) return;
    const note = changeNote.trim();
    if (note.length < 3) {
      setMsg(null);
      setErr(null);
      setFieldErr({ field: "changeNote", message: t.errChangeNote });
      return;
    }
    setBusy("change");
    setErr(null);
    setMsg(null);
    try {
      const res = await authFetch(`/bookings/${encodeURIComponent(booking.id)}/handoff-details/request-change`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        booking?: HandoffBooking;
        error?: { message?: string; details?: { fieldErrors?: Record<string, string[]> } };
      };
      if (!res.ok || !data.booking) {
        const fieldErrors = data.error?.details?.fieldErrors;
        const firstField = fieldErrors ? Object.values(fieldErrors).flat()[0] : undefined;
        setErr(firstField || data.error?.message || t.errChange);
        return;
      }
      setBooking(data.booking);
      setChangeNote("");
      setShowChange(false);
      setMsg(t.changeRequestedOk);
      void load(true);
    } catch {
      setErr(t.networkError);
    } finally {
      setBusy("");
    }
  }

  if (!auth) {
    return (
      <SafeAreaView style={styles.safe}>
        <Stack.Screen options={{ title: t.headerTitle }} />
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.headerTitle}</Text>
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
            <Text style={styles.sectionTitle}>{t.headerTitle}</Text>
            <Text style={styles.muted}>{t.missingBooking}</Text>
            <Link href="/messages" asChild><HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>{t.openMessages}</Text></HoverPressable></Link>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView style={styles.safe}>
        <Stack.Screen options={{ title: t.headerTitle }} />
        <ScrollView contentContainerStyle={styles.container}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.headerTitle}</Text>
            {loading ? <Text style={styles.muted}>{t.loading}</Text> : null}
            {err ? <Text style={styles.error}>{err}</Text> : null}
            {!loading && err ? (
              <Link href="/my-bookings" asChild><HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>{t.openBookings}</Text></HoverPressable></Link>
            ) : null}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  const variant = variantOf(booking);
  const defs = VARIANT_FIELDS[variant];
  const isOwner = booking.role === "owner";
  const canAct = EDITABLE_STATUSES.includes(booking.status);
  const canRespond = ["APPROVED", "IN_TRANSIT"].includes(booking.status);
  const methodLabel = t.handoffMethodLabels[booking.handoffMethod] ?? booking.handoffMethod;
  const planLabel = booking.handoffMethod === "DELIVERY" && booking.deliveryPlan
    ? t.deliveryPlanLabels[booking.deliveryPlan] ?? booking.deliveryPlan
    : null;
  const details = booking.handoffDetails;
  const hasDetails = !!details && Object.values(details).some((v) => typeof v === "string" && v.trim().length > 0);
  const statusTone = booking.handoffDetailsStatus === "CONFIRMED"
    ? styles.statusConfirmed
    : booking.handoffDetailsStatus === "CHANGE_REQUESTED"
      ? styles.statusChange
      : booking.handoffDetailsStatus === "SENT"
        ? styles.statusSent
        : styles.statusNone;

  const showOwnerForm = isOwner && canAct && (booking.handoffDetailsStatus === "NONE" || ownerEditing);

  const systemNote = details?.instructions ? extractSystemNote(details.instructions).note : null;
  const detailRows = hasDetails ? defs.map((def) => {
    let value = details?.[def.key];
    if (def.key === "instructions" && typeof value === "string") {
      value = extractSystemNote(value).rest;
    }
    if (!value) return null;
    return (
      <View key={def.key} style={styles.detailRow}>
        <Text style={styles.detailLabel}>{t.fields[def.key].label}</Text>
        <Text style={styles.detailValue}>{value}</Text>
      </View>
    );
  }) : null;

  const changeRequestForm = (
    <View style={styles.changeForm}>
      {fieldErr && fieldErr.field === "changeNote" ? <Text style={styles.hint}>{fieldErr.message}</Text> : null}
      <TextInput
        style={[styles.input, styles.inputMultiline]}
        value={changeNote}
        onChangeText={(value) => { setChangeNote(value); if (fieldErr && fieldErr.field === "changeNote") setFieldErr(null); }}
        placeholder={t.changeNotePlaceholder}
        multiline
        maxLength={300}
        editable={!busy}
      />
      <View style={styles.actions}>
        <HoverPressable style={[styles.primaryButton, styles.actionGrow]} onPress={() => void submitChange()} disabled={!!busy}>
          <Text style={styles.primaryButtonText}>{busy === "change" ? t.changeSubmitting : t.changeSubmitBtn}</Text>
        </HoverPressable>
        <HoverPressable style={styles.secondaryButton} onPress={() => { setShowChange(false); setErr(null); setFieldErr(null); }} disabled={!!busy}>
          <Text style={styles.secondaryButtonText}>{t.cancelChangeBtn}</Text>
        </HoverPressable>
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <Stack.Screen options={{ title: t.headerTitle }} />
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{t.heroEyebrow}</Text>
          <Text style={styles.heroTitle}>{booking.toolTitle}</Text>
          <Text style={styles.heroSub}>
            {t.withPerson(booking.other.name)}{booking.other.area ? ` · ${booking.other.area}` : ""}
          </Text>
        </View>

        <View style={styles.precaution}>
          <Text style={styles.precautionTitle}>{t.safetyTitle}</Text>
          <Text style={styles.precautionText}>{t.safetyBody}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t.summaryTitle}</Text>
          <Text style={styles.muted}>{t.handoffMethod}: {methodLabel}</Text>
          {planLabel ? <Text style={styles.muted}>{t.deliveryPlan}: {planLabel}</Text> : null}
          {booking.handoffNote ? <Text style={styles.muted}>{t.requestNote}: {booking.handoffNote}</Text> : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>{t.statusTitle}</Text>
          <View style={[styles.statusBadge, statusTone]}>
            <Text style={styles.statusBadgeText}>{t.statusLabels[booking.handoffDetailsStatus] ?? booking.handoffDetailsStatus}</Text>
          </View>
          <Text style={styles.muted}>{statusHint(t, booking)}</Text>
          {booking.handoffDetailsStatus === "CHANGE_REQUESTED" && booking.handoffDetailsChangeNote ? (
            <View style={styles.changeBox}>
              <Text style={styles.changeLabel}>{t.changeNoteTitle}</Text>
              <Text style={styles.changeText}>{booking.handoffDetailsChangeNote}</Text>
            </View>
          ) : null}
          {booking.handoffDetailsFilledAt ? <Text style={styles.timestamp}>{t.filledAt(fmtWhen(booking.handoffDetailsFilledAt))}</Text> : null}
          {booking.handoffDetailsConfirmedAt ? <Text style={styles.timestamp}>{t.confirmedAt(fmtWhen(booking.handoffDetailsConfirmedAt))}</Text> : null}
        </View>

        {msg ? <Text style={styles.success}>{msg}</Text> : null}
        {err ? <Text style={styles.error}>{err}</Text> : null}

        {isOwner && booking.status === "PENDING" ? (
          <View style={styles.card}>
            <Text style={styles.muted}>{t.ownerPendingNote}</Text>
            <Link href="/my-bookings" asChild>
              <HoverPressable style={styles.primaryButton}><Text style={styles.primaryButtonText}>{t.openBookings}</Text></HoverPressable>
            </Link>
          </View>
        ) : null}

        {isOwner && canAct ? (
          showOwnerForm ? (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>
                {booking.handoffDetailsStatus === "NONE" ? t.formTitleNew : t.formTitleUpdate}
              </Text>
              <Text style={styles.hint}>{t.formSubtitle}</Text>
              {booking.handoffDetailsStatus !== "NONE" && booking.handoffDetailsStatus !== "CHANGE_REQUESTED" ? (
                <View style={styles.warnBox}><Text style={styles.warnText}>{t.resendWarning}</Text></View>
              ) : null}
              {defs.map((def) => {
                const isDate = DATE_KEYS.has(def.key);
                const isTime = TIME_KEYS.has(def.key);
                return (
                  <View key={def.key} style={styles.field}>
                    <Text style={styles.label}>{t.fields[def.key].label}{def.required ? " *" : ""}</Text>
                    {fieldErr && fieldErr.field === def.key ? <Text style={styles.hint}>{fieldErr.message}</Text> : null}
                    {isDate ? (
                      <>
                        <TextInput
                          style={styles.input}
                          value={form[def.key]}
                          editable={false}
                          placeholder={t.fields[def.key].placeholder}
                          maxLength={10}
                        />
                        <Pressable
                          style={styles.calButton}
                          onPress={() => { setCalKey(def.key); setCalOpen(true); }}
                          accessibilityRole="button"
                          disabled={!!busy}
                        >
                          <Text style={styles.calButtonText}>{cal.chooseDate}</Text>
                        </Pressable>
                      </>
                    ) : isTime ? (
                      <>
                        <TextInput
                          style={styles.input}
                          value={form[def.key]}
                          editable={false}
                          placeholder={t.fields[def.key].placeholder}
                          maxLength={60}
                        />
                        <Pressable
                          style={styles.calButton}
                          onPress={() => { setTimeKey(def.key); setTimeOpen(true); }}
                          accessibilityRole="button"
                          disabled={!!busy}
                        >
                          <Text style={styles.calButtonText}>{timeCopy.chooseTime}</Text>
                        </Pressable>
                      </>
                    ) : (
                      <TextInput
                        style={[styles.input, def.multiline && styles.inputMultiline]}
                        value={form[def.key]}
                        onChangeText={(value) => { setForm((prev) => ({ ...prev, [def.key]: value })); if (fieldErr && fieldErr.field === def.key) setFieldErr(null); }}
                        placeholder={t.fields[def.key].placeholder}
                        multiline={def.multiline}
                        maxLength={def.multiline ? 500 : 200}
                        editable={!busy}
                      />
                    )}
                  </View>
                );
              })}

              {confirmSend ? (
                <View style={styles.confirmBox}>
                  <Text style={styles.confirmTitle}>{t.confirmSendTitle}</Text>
                  <Text style={styles.confirmBody}>{t.confirmSendBody}</Text>
                  <View style={styles.actions}>
                    <HoverPressable style={[styles.primaryButton, styles.actionGrow, busy === "save" && styles.buttonDisabled]} onPress={() => void saveDetails()} disabled={!!busy}>
                      <Text style={styles.primaryButtonText}>{busy === "save" ? t.saving : t.confirmSendYes}</Text>
                    </HoverPressable>
                    <HoverPressable style={styles.secondaryButton} onPress={() => setConfirmSend(false)} disabled={!!busy}>
                      <Text style={styles.secondaryButtonText}>{t.confirmSendNo}</Text>
                    </HoverPressable>
                  </View>
                </View>
              ) : (
                <View style={styles.actions}>
                  <HoverPressable style={[styles.primaryButton, styles.actionGrow]} onPress={() => { setErr(null); setMsg(null); setConfirmSend(true); }} disabled={!!busy}>
                    <Text style={styles.primaryButtonText}>
                      {booking.handoffDetailsStatus === "NONE" ? t.saveBtn : t.editBtn}
                    </Text>
                  </HoverPressable>
                  {ownerEditing ? (
                    <HoverPressable style={styles.secondaryButton} onPress={() => { setOwnerEditing(false); setConfirmSend(false); setFieldErr(null); setForm(formFromDetails(booking.handoffDetails)); }} disabled={!!busy}>
                      <Text style={styles.secondaryButtonText}>{t.confirmAgreeNo}</Text>
                    </HoverPressable>
                  ) : null}
                </View>
              )}
            </View>
          ) : (
            <View style={styles.card}>
              <Text style={styles.sectionTitle}>{t.detailsTitle}</Text>
              {systemNote ? <View style={styles.systemNoteBox}><Text style={styles.systemNoteText}>{systemNote}</Text></View> : null}
              {detailRows}
              {canAct ? (
                <HoverPressable style={[styles.secondaryButton, styles.editDetailsBtn]} onPress={() => { setOwnerEditing(true); setConfirmSend(false); setMsg(null); setErr(null); setFieldErr(null); }} disabled={!!busy}>
                  <Text style={styles.secondaryButtonText}>{t.editDetailsBtn}</Text>
                </HoverPressable>
              ) : null}
            </View>
          )
        ) : null}

        {isOwner && !canAct && booking.status !== "PENDING" && hasDetails ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.detailsTitle}</Text>
            {systemNote ? <View style={styles.systemNoteBox}><Text style={styles.systemNoteText}>{systemNote}</Text></View> : null}
            {detailRows}
          </View>
        ) : null}

        {!isOwner ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>{t.detailsTitle}</Text>
            {systemNote ? <View style={styles.systemNoteBox}><Text style={styles.systemNoteText}>{systemNote}</Text></View> : null}
            {hasDetails ? detailRows : <Text style={styles.muted}>{t.noDetailsBorrower}</Text>}
          </View>
        ) : null}

        {history.length > 0 ? (
          <View style={styles.historyCard}>
            <Text style={styles.historyTitle}>{t.historyTitle}</Text>
            {history.map((item, index) => (
              <View key={item.id} style={[styles.historyRow, index > 0 && styles.historyRowBorder]}>
                <View style={styles.historyTop}>
                  <Text style={styles.historyAction}>{t.historyTypes[item.type] ?? item.type}</Text>
                  <Text style={styles.historyTime}>{fmtWhen(item.createdAt)}</Text>
                </View>
                <Text style={styles.historyMeta}>{t.historyBy(item.actor.name)}</Text>
                {item.type === "CHANGE_REQUESTED" && item.body ? (
                  <Text style={styles.historyNote}>{item.body}</Text>
                ) : null}
              </View>
            ))}
          </View>
        ) : null}

        {!isOwner ? (
          <>
            {canRespond && booking.handoffDetailsStatus === "SENT" ? (
              <View style={styles.card}>
                {confirmAgree ? (
                  <View style={styles.confirmBox}>
                    <Text style={styles.confirmTitle}>{t.confirmAgreeTitle}</Text>
                    <Text style={styles.confirmBody}>{t.confirmAgreeBody}</Text>
                    <View style={styles.actions}>
                      <HoverPressable style={[styles.primaryButton, styles.actionGrow, busy === "confirm" && styles.buttonDisabled]} onPress={() => void confirmDetails()} disabled={!!busy}>
                        <Text style={styles.primaryButtonText}>{busy === "confirm" ? t.confirming : t.confirmAgreeYes}</Text>
                      </HoverPressable>
                      <HoverPressable style={styles.secondaryButton} onPress={() => setConfirmAgree(false)} disabled={!!busy}>
                        <Text style={styles.secondaryButtonText}>{t.confirmAgreeNo}</Text>
                      </HoverPressable>
                    </View>
                  </View>
                ) : (
                  <HoverPressable style={[styles.primaryButton, busy === "confirm" && styles.buttonDisabled]} onPress={() => { setErr(null); setMsg(null); setConfirmAgree(true); }} disabled={!!busy}>
                    <Text style={styles.primaryButtonText}>{t.confirmBtn}</Text>
                  </HoverPressable>
                )}
                {showChange ? changeRequestForm : (
                  <HoverPressable style={styles.secondaryButton} onPress={() => { setErr(null); setMsg(null); setShowChange(true); setConfirmAgree(false); setFieldErr(null); }} disabled={!!busy}>
                    <Text style={styles.secondaryButtonText}>{t.requestChangeBtn}</Text>
                  </HoverPressable>
                )}
              </View>
            ) : null}

            {canRespond && booking.handoffDetailsStatus === "CONFIRMED" ? (
              <View style={styles.card}>
                {showChange ? changeRequestForm : (
                  <HoverPressable style={styles.secondaryButton} onPress={() => { setErr(null); setMsg(null); setShowChange(true); setFieldErr(null); }} disabled={!!busy}>
                    <Text style={styles.secondaryButtonText}>{t.requestChangeBtn}</Text>
                  </HoverPressable>
                )}
              </View>
            ) : null}

            {canRespond && booking.handoffDetailsStatus === "CHANGE_REQUESTED" ? (
              <View style={styles.card}>
                <Text style={styles.muted}>{t.waitingForUpdate}</Text>
              </View>
            ) : null}
          </>
        ) : null}

        <View style={styles.footerLinks}>
          <Link href="/my-bookings" asChild>
            <HoverPressable style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>{t.openBookings}</Text></HoverPressable>
          </Link>
          <Link href="/messages" asChild>
            <HoverPressable style={styles.secondaryButton}><Text style={styles.secondaryButtonText}>{t.openMessages}</Text></HoverPressable>
          </Link>
        </View>
        <CalendarModal
          key={`${calKey ?? "none"}-${calOpen ? "open" : "closed"}-${calKey ? form[calKey] : ""}`}
          visible={calOpen}
          value={calKey ? form[calKey] : ""}
          onSelect={(v) => { if (calKey) setForm((prev) => ({ ...prev, [calKey]: v })); setCalOpen(false); }}
          onClose={() => setCalOpen(false)}
          title={calKey ? t.fields[calKey].label : ""}
          cal={cal}
        />
        <TimeWindowModal
          key={`${timeKey ?? "none"}-${timeOpen ? "open" : "closed"}-${timeKey ? form[timeKey] : ""}`}
          visible={timeOpen}
          value={timeKey ? form[timeKey] : ""}
          onSelect={(v) => { if (timeKey) setForm((prev) => ({ ...prev, [timeKey]: v })); setTimeOpen(false); }}
          onClose={() => setTimeOpen(false)}
          title={timeKey ? t.fields[timeKey].label : ""}
          copy={timeCopy}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F6F1E8" },
  container: { padding: 20, gap: 14, paddingBottom: 40 },
  hero: { backgroundColor: "#1E5B3F", borderRadius: 22, padding: 22, gap: 6, borderWidth: 1, borderColor: "#2A6A4C" },
  eyebrow: { color: "#F9D77E", fontWeight: "800", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.6 },
  heroTitle: { color: "#FFFDF7", fontSize: 26, lineHeight: 32, fontWeight: "900" },
  heroSub: { color: "#EAF4EC", fontSize: 14, lineHeight: 20 },
  card: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: "#2D241C" },
  muted: { fontSize: 13, color: "#6A5A45", lineHeight: 19 },
  hint: { fontSize: 12, color: "#6A5A45", lineHeight: 18 },
  error: { fontSize: 13, color: "#B33A2B", fontWeight: "700", paddingHorizontal: 4 },
  success: { fontSize: 13, color: "#1E7A45", fontWeight: "700", paddingHorizontal: 4 },
  timestamp: { fontSize: 11, color: "#8A7A63" },
  statusBadge: { alignSelf: "flex-start", paddingVertical: 5, paddingHorizontal: 10, borderRadius: 999 },
  statusNone: { backgroundColor: "#8A7A63" },
  statusSent: { backgroundColor: "#B7791F" },
  statusConfirmed: { backgroundColor: "#1E7A45" },
  statusChange: { backgroundColor: "#B33A2B" },
  statusBadgeText: { color: "#FFFDF7", fontWeight: "900", fontSize: 12 },
  changeBox: { backgroundColor: "#FFF7E0", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, gap: 3, borderWidth: 1, borderColor: "#EBD39B" },
  changeLabel: { fontSize: 11, fontWeight: "800", color: "#7A4A10", textTransform: "uppercase", letterSpacing: 0.4 },
  changeText: { fontSize: 13, lineHeight: 19, color: "#5B3A1A" },
  warnBox: { backgroundColor: "#FFF7E0", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: "#EBD39B" },
  warnText: { fontSize: 12, lineHeight: 18, color: "#7A4A10" },
  confirmBox: { backgroundColor: "#F3FAF6", borderRadius: 12, padding: 12, gap: 8, borderWidth: 1, borderColor: "#CFE6D8" },
  confirmTitle: { fontSize: 14, fontWeight: "800", color: "#1E5B3F" },
  confirmBody: { fontSize: 12, lineHeight: 18, color: "#355A46" },
  field: { gap: 4 },
  label: { fontSize: 12, fontWeight: "800", color: "#2D241C" },
  input: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#FFFCF7", color: "#2D241C", fontSize: 14 },
  inputMultiline: { minHeight: 76, textAlignVertical: "top" },
  detailRow: { gap: 2, paddingVertical: 8, borderTopWidth: 1, borderTopColor: "#F0E6D2" },
  detailLabel: { fontSize: 11, fontWeight: "800", color: "#1E5B3F", textTransform: "uppercase", letterSpacing: 0.4 },
  detailValue: { fontSize: 14, color: "#2D241C", lineHeight: 20, fontWeight: "600" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center" },
  actionGrow: { flexGrow: 1 },
  changeForm: { gap: 8 },
  primaryButton: { backgroundColor: "#F2B94B", paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, alignItems: "center" },
  primaryButtonText: { color: "#3D2A10", fontWeight: "900", fontSize: 14, textAlign: "center" },
  buttonDisabled: { opacity: 0.6 },
  secondaryButton: { backgroundColor: "#FFF1D6", paddingVertical: 11, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: "#E6D6B8", alignItems: "center" },
  secondaryButtonText: { color: "#6A4A1E", fontWeight: "800", fontSize: 13, textAlign: "center" },
  editDetailsBtn: { alignSelf: "flex-start", paddingHorizontal: 16 },
  historyCard: { backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 4, borderWidth: 1, borderColor: "#ECDDC2" },
  historyTitle: { fontSize: 16, fontWeight: "800", color: "#2D241C", marginBottom: 4 },
  historyRow: { paddingVertical: 8, gap: 2 },
  historyRowBorder: { borderTopWidth: 1, borderTopColor: "#F0E6D2" },
  historyTop: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
  historyAction: { flex: 1, fontSize: 13, fontWeight: "800", color: "#2D241C" },
  historyTime: { fontSize: 11, color: "#8A7A63" },
  historyMeta: { fontSize: 12, color: "#6A5A45" },
  historyNote: { fontSize: 12, lineHeight: 18, color: "#7A4A10" },
  footerLinks: { gap: 8, marginTop: 4 },
  precaution: { backgroundColor: "#FFF7E0", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10, gap: 3, borderWidth: 1, borderColor: "#EBD39B" },
  precautionTitle: { fontSize: 12, fontWeight: "800", color: "#7A4A10", textTransform: "uppercase", letterSpacing: 0.4 },
  precautionText: { fontSize: 12, lineHeight: 18, color: "#6A4A1E" },
  calBackdrop: { flex: 1, backgroundColor: "rgba(45, 36, 28, 0.5)", justifyContent: "center", alignItems: "center", padding: 20 },
  calCard: { width: "100%", maxWidth: 360, backgroundColor: "#FFFFFF", borderRadius: 18, padding: 16, gap: 10, borderWidth: 1, borderColor: "#ECDDC2" },
  calTitle: { fontSize: 16, fontWeight: "800", color: "#2D241C" },
  calHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  calNavBtn: { padding: 6, borderRadius: 8, backgroundColor: "#FFF7E0" },
  calNavText: { fontSize: 16, fontWeight: "900", color: "#7A4A10" },
  calMonth: { fontSize: 14, fontWeight: "800", color: "#2D241C" },
  calWeekRow: { flexDirection: "row", justifyContent: "space-between", gap: 4 },
  calWeekCell: { flex: 1, textAlign: "center", fontSize: 11, fontWeight: "700", color: "#6A5A45", paddingVertical: 4 },
  calGrid: { flexDirection: "row", flexWrap: "wrap", gap: 4 },
  calCell: { width: 34, height: 34, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  calCellSelected: { backgroundColor: "#1E5B3F" },
  calCellToday: { borderWidth: 1, borderColor: "#F2B94B" },
  calCellText: { fontSize: 13, color: "#2D241C", fontWeight: "700" },
  calCellTextSelected: { color: "#FFFFFF", fontWeight: "900" },
  calActions: { flexDirection: "row", gap: 8, justifyContent: "flex-end" },
  calActionBtn: { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 10, backgroundColor: "#FFF1D6" },
  calActionText: { color: "#6A4A1E", fontWeight: "800", fontSize: 13 },
  calButton: { alignSelf: "flex-start", backgroundColor: "#FFF1D6", paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: "#E6D6B8" },
  calButtonText: { color: "#6A4A1E", fontWeight: "800", fontSize: 12 },
  systemNoteBox: { backgroundColor: "#F3F7FF", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, borderWidth: 1, borderColor: "#D6E3F5" },
  systemNoteText: { fontSize: 12, lineHeight: 18, color: "#35506F", fontWeight: "700" },
  timePart: { gap: 8 },
  timePartLabel: { fontSize: 13, fontWeight: "800", color: "#2D241C" },
  timeRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center", gap: 10 },
  timeCol: { alignItems: "center", gap: 4, minWidth: 56 },
  timeColLabel: { fontSize: 10, fontWeight: "700", color: "#6A5A45", textTransform: "uppercase" },
  timeBtn: { paddingVertical: 4, paddingHorizontal: 10, borderRadius: 8, backgroundColor: "#FFF7E0", borderWidth: 1, borderColor: "#ECDDC2" },
  timeBtnText: { fontSize: 12, fontWeight: "900", color: "#7A4A10" },
  timeValue: { fontSize: 18, fontWeight: "900", color: "#2D241C", minWidth: 40, textAlign: "center" },
  timeSep: { fontSize: 20, fontWeight: "900", color: "#6A5A45", paddingBottom: 8 },
  timeDivider: { height: 1, backgroundColor: "#ECDDC2", marginVertical: 4 },
  timeOkBtn: { backgroundColor: "#1E5B3F" },
  timeOkText: { color: "#FFFFFF" },
});
