import { useEffect, useMemo, useState } from "react";
import { SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Link, useLocalSearchParams, useRouter } from "expo-router";
import { API_BASE_URL, useAuth } from "../lib/auth";
import { HoverPressable } from "../components/HoverPressable";
import { ScrollTopButton, useScrollToTop } from "../components/ScrollToTop";
import { TrustScoreText } from "../components/TrustScoreText";

type BookingResponse = {
  booking?: { id: string; status: string; returnDueAt: string; borrowDays: number; intendedUse: string; handoffMethod?: string; deliveryPlan?: string | null; handoffNote?: string | null };
  error?: { message?: string; code?: string; details?: unknown };
};
type Lang = "taglish" | "bisaya" | "tagalog" | "ilocano" | "english";
type HandoffMethod = "MEETUP" | "PICKUP" | "DELIVERY";
type DeliveryPlan = "BORROWER_COURIER" | "OWNER_DELIVERY" | "MEET_HALFWAY";
const HANDOFF_METHODS: HandoffMethod[] = ["MEETUP", "PICKUP", "DELIVERY"];
const DELIVERY_PLANS: DeliveryPlan[] = ["BORROWER_COURIER", "OWNER_DELIVERY", "MEET_HALFWAY"];
const HANDOFF_COPY: Record<Lang, {
  title: string;
  noteLabel: string;
  deliveryPlanLabel: string;
  deliveryPlans: Record<DeliveryPlan, string>;
  deliveryFrom: string;
  deliveryAskFor: string;
  deliveryPrompt: string;
  deliveryMessageHint: string;
  deliveryHelp: Record<DeliveryPlan, string>;
  notePh: Record<HandoffMethod, string>;
  options: Record<HandoffMethod, { label: string; hint: string }>;
}> = {
  taglish: {
    title: "Paano mo kukunin ang item?",
    noteLabel: "Handoff note (required)",
    deliveryPlanLabel: "Delivery plan (required)",
    deliveryPlans: {
      BORROWER_COURIER: "Borrower mag-book ng courier at magbabayad (Lalamove/J&T)",
      OWNER_DELIVERY: "Owner ang mag-aayos ng delivery; magkasundo sa fee",
      MEET_HALFWAY: "Meet halfway; sagot ng borrower ang pamasahe",
    },
    deliveryFrom: "Item mula kay",
    deliveryAskFor: "Hingin kay",
    deliveryPrompt: "Pumili ng delivery plan para makita kung paano i-book ang courier.",
    deliveryMessageHint: "Pagkatapos ma-approve, ipapadala ng owner ang eksaktong pickup address, contact person, at pickup time sa Handoff form. Makikita mo ito sa My Bookings → Handoff details — i-confirm kung OK o humingi ng pagbabago.",
    deliveryHelp: {
      BORROWER_COURIER: "Huwag mag-book agad ng courier. Ipadala muna ang request. Pag na-approve, i-fill ng owner ang handoff form (pickup address, contact person, pickup time). I-review at i-confirm mo ito sa Handoff details, tapos mag-book ng Lalamove/J&T.",
      OWNER_DELIVERY: "Ang owner ang mag-aayos ng courier. Pag na-approve, ipapadala niya sa handoff form ang drop-off address, fee, at oras. I-review at i-confirm mo bago dumating.",
      MEET_HALFWAY: "Magkita sa ligtas na public place. Pag na-approve, ipapadala ng owner ang meetup place at oras sa handoff form. I-review at i-confirm mo ito.",
    },
    notePh: {
      MEETUP: "e.g. Barangay hall, 5pm",
      PICKUP: "e.g. Sabado 10am sa gate ng owner",
      DELIVERY: "Delivery address, landmark, at preferred time",
    },
    options: {
      MEETUP: { label: "Meet up", hint: "Magkita sa ligtas at public na lugar." },
      PICKUP: { label: "Pick up", hint: "Kunin ang item sa lugar ng owner." },
      DELIVERY: { label: "Delivery", hint: "Piliin ang delivery plan, tapos ilagay ang address/landmark at oras sa note." },
    },
  },
  tagalog: {
    title: "Paano mo kukunin ang item?",
    noteLabel: "Handoff note (kailangan)",
    deliveryPlanLabel: "Delivery plan (kailangan)",
    deliveryPlans: {
      BORROWER_COURIER: "Borrower ang mag-book ng courier at siya ang magbabayad (Lalamove/J&T)",
      OWNER_DELIVERY: "Owner ang mag-aayos ng delivery; mag-usap sa fee",
      MEET_HALFWAY: "Magkita sa gitna; sagot ng borrower ang pamasahe",
    },
    deliveryFrom: "Item mula kay",
    deliveryAskFor: "Hingin kay",
    deliveryPrompt: "Pumili ng delivery plan para makita kung paano mag-book ng courier.",
    deliveryMessageHint: "Kapag naaprubahan na, ipapadala ng may-ari ang eksaktong pickup address, contact person, at oras ng pickup sa Handoff form. Makikita mo ito sa My Bookings → Handoff details — kumpirmahin kung OK o humingi ng pagbabago.",
    deliveryHelp: {
      BORROWER_COURIER: "Huwag munang mag-book ng courier. Ipadala muna ang request. Kapag naaprubahan, pupunan ng may-ari ang handoff form (pickup address, contact person, oras ng pickup). Suriin at kumpirmahin ito sa Handoff details, saka mag-book ng Lalamove/J&T.",
      OWNER_DELIVERY: "Ang may-ari ang mag-aayos ng courier. Kapag naaprubahan, ipapadala niya sa handoff form ang drop-off address, fee, at oras. Suriin at kumpirmahin bago dumating.",
      MEET_HALFWAY: "Magkita sa ligtas at pampublikong lugar. Kapag naaprubahan, ipapadala ng may-ari ang lugar at oras ng pagkikita sa handoff form. Suriin at kumpirmahin ito.",
    },
    notePh: {
      MEETUP: "hal. Barangay hall, 5pm",
      PICKUP: "hal. Sabado 10am sa gate ng owner",
      DELIVERY: "Delivery address, landmark, at oras",
    },
    options: {
      MEETUP: { label: "Meet up", hint: "Magkita sa ligtas at public na lugar." },
      PICKUP: { label: "Pick up", hint: "Kunin ang item sa lugar ng owner." },
      DELIVERY: { label: "Delivery", hint: "Pumili ng delivery plan, tapos ilagay ang address/landmark at oras sa note." },
    },
  },
  bisaya: {
    title: "Unsaon nimo pagkuha ang item?",
    noteLabel: "Handoff note (kinahanglan)",
    deliveryPlanLabel: "Delivery plan (kinahanglan)",
    deliveryPlans: {
      BORROWER_COURIER: "Borrower ang mag-book og courier ug siya ang mobayad (Lalamove/J&T)",
      OWNER_DELIVERY: "Owner ang mo-arrange sa delivery; magsabot sa fee",
      MEET_HALFWAY: "Magkita sa tunga; ang borrower ang mobayad sa plete",
    },
    deliveryFrom: "Item gikan ni",
    deliveryAskFor: "Pangitaa si",
    deliveryPrompt: "Pili og delivery plan para makita kung unsaon pag-book og courier.",
    deliveryMessageHint: "Kung na-approve na, ipadala sa owner ang eksaktong pickup address, contact person, ug oras sa Handoff form. Makita nimo kini sa My Bookings → Handoff details — kumpirmaha kung OK o pangayo og pagbag-o.",
    deliveryHelp: {
      BORROWER_COURIER: "Ayaw una pag-book og courier. Ipadala una ang request. Kung na-approve na, pun-an sa owner ang handoff form (pickup address, contact person, oras sa pickup). Susiha ug kumpirmaha kini sa Handoff details, dayon mag-book og Lalamove/J&T.",
      OWNER_DELIVERY: "Ang owner ang mo-arrange sa courier. Kung na-approve na, ipadala niya sa handoff form ang drop-off address, fee, ug oras. Susiha ug kumpirmaha bago moabot.",
      MEET_HALFWAY: "Magkita sa luwas ug publikong lugar. Kung na-approve na, ipadala sa owner ang lugar ug oras sa pagkita sa handoff form. Susiha ug kumpirmaha kini.",
    },
    notePh: {
      MEETUP: "hal. Barangay hall, 5pm",
      PICKUP: "hal. Sabado 10am sa gate sa owner",
      DELIVERY: "Delivery address, landmark, ug oras",
    },
    options: {
      MEETUP: { label: "Meet up", hint: "Magkita sa luwas ug public nga lugar." },
      PICKUP: { label: "Pick up", hint: "Kuhaon ang item sa lugar sa owner." },
      DELIVERY: { label: "Delivery", hint: "Pili og delivery plan, unya ibutang ang address/landmark ug oras sa note." },
    },
  },
  ilocano: {
    title: "Kasano a maala ti item?",
    noteLabel: "Handoff note (kailangan)",
    deliveryPlanLabel: "Delivery plan (kailangan)",
    deliveryPlans: {
      BORROWER_COURIER: "Ti agbulod ti ag-book ti courier ken agbayad (Lalamove/J&T)",
      OWNER_DELIVERY: "Ti owner ti mangasikaso ti delivery; agkasundua ti fee",
      MEET_HALFWAY: "Agkikita iti tengnga; ti agbulod ti agbayad ti plete",
    },
    deliveryFrom: "Item manipud kenni",
    deliveryAskFor: "Saludsoden kenni",
    deliveryPrompt: "Pilien ti delivery plan tapno makita no kasano ti ag-book ti courier.",
    deliveryMessageHint: "No na-approve, ipatulod ti owner ti eksakto a pickup address, contact person, ken pickup time iti Handoff form. Makita mo dayta iti My Bookings → Handoff details — kumpirmaren no OK wenno agkiddaw ti panagbaliw.",
    deliveryHelp: {
      BORROWER_COURIER: "Dagka pay ag-book ti courier. Ipatulod umuna ti request. No na-approve, punoen ti owner ti handoff form (pickup address, contact person, pickup time). Kitaen ken kumpirmaren dayta iti Handoff details, santa ag-book ti Lalamove/J&T.",
      OWNER_DELIVERY: "Ti owner ti mangasikaso ti courier. No na-approve, ipatulodna iti handoff form ti drop-off address, fee, ken oras. Kitaen ken kumpirmaren bago dumteng.",
      MEET_HALFWAY: "Agkikita iti natalged a pampubliko a lugar. No na-approve, ipatulod ti owner ti lugar ken oras ti pagkikita iti handoff form. Kitaen ken kumpirmaren dayta.",
    },
    notePh: {
      MEETUP: "hal. Barangay hall, 5pm",
      PICKUP: "hal. Sabado 10am iti gate ti owner",
      DELIVERY: "Delivery address, landmark, ken oras",
    },
    options: {
      MEETUP: { label: "Agkita", hint: "Agkikita iti natalged a publiko a lugar." },
      PICKUP: { label: "Pick up", hint: "Alaen ti item iti lugar ti owner." },
      DELIVERY: { label: "Delivery", hint: "Pilien ti delivery plan, santa ilagay ti address/landmark ken oras iti note." },
    },
  },
  english: {
    title: "How will you get the item?",
    noteLabel: "Handoff note (required)",
    deliveryPlanLabel: "Delivery plan (required)",
    deliveryPlans: {
      BORROWER_COURIER: "Borrower books courier and pays (Lalamove/J&T)",
      OWNER_DELIVERY: "Owner arranges delivery; fee agreed in advance",
      MEET_HALFWAY: "Meet halfway; borrower covers fare",
    },
    deliveryFrom: "Item from",
    deliveryAskFor: "Ask for",
    deliveryPrompt: "Choose a delivery plan to see how to book the courier.",
    deliveryMessageHint: "Once approved, the owner fills in the Handoff form with the exact pickup address, contact person, and pickup time. Open My Bookings → Handoff details to review and confirm, or request a change.",
    deliveryHelp: {
      BORROWER_COURIER: "Don't book the courier yet. Send the request first. Once approved, the owner fills in the handoff form (pickup address, contact person, pickup time). Review and confirm it in Handoff details, then book Lalamove/J&T.",
      OWNER_DELIVERY: "The owner arranges the courier. Once approved, they send the drop-off address, fee, and time in the handoff form. Review and confirm before it arrives.",
      MEET_HALFWAY: "Meet at a safe public place. Once approved, the owner sends the meeting spot and time in the handoff form. Review and confirm it.",
    },
    notePh: {
      MEETUP: "e.g. Barangay hall, 5pm",
      PICKUP: "e.g. Saturday 10am at owner's gate",
      DELIVERY: "Delivery address, landmark, and preferred time",
    },
    options: {
      MEETUP: { label: "Meet up", hint: "Meet in a safe public place." },
      PICKUP: { label: "Pick up", hint: "Collect the item from the owner's place." },
      DELIVERY: { label: "Delivery", hint: "Choose a delivery plan, then add the address/landmark and time in the note." },
    },
  },
};
const LANG_KEY = "hirambayan_lang";
function readSavedLang(): Lang {
  try { const v = (globalThis as any).localStorage?.getItem(LANG_KEY); if (v === "taglish" || v === "bisaya" || v === "tagalog" || v === "ilocano" || v === "english") return v; } catch {}
  return "taglish";
}
const COPY: Record<Lang, any> = {
  taglish: {
    eyebrow: "Hiram request", title: "Borrow with clear usapan", subtitle: "Quick form: how long, what for, return date. One-tap agreement keeps it fair.",
    needAcct: "Account needed", needAcctHint: "Log in or create an account (alias/nickname) to borrow.", goAcct: "Go to Account",
    borrowingAs: "Borrowing as", owner: "Owner", areaNotSet: "area not set", diffArea: "Different area from yours. Agree on a safe public meetup/return plan before borrowing.",
    ownerNoArea: "Owner area not set. Confirm meetup/return details before borrowing.",
    toolId: "Tool ID", toolLocked: "This item is locked from the listing. The Tool ID can't be changed.", toolMissing: "Open an item from the home feed and tap Borrow to start a request.", pickFromFeed: "Browse items", start: "Start date (YYYY-MM-DD)", days: "How long? (days)", use: "What will you use it for?", usePh: "e.g. Pagkakabit ng shelf sa bahay",
    dueTitle: "Return due date", dueInvalid: "Enter valid start date + days", rule: "Rule: late return = -5 trust score/day (max -50).", handoffResult: "Handoff",
    agreeTitle: "I agree to the HiramBayan Borrowing Agreement",
    agreeText: "I will use it for the stated purpose, care for it, and return it on or before the due date. Late return or misuse may deduct trust score and be recorded. If the item is not returned or is overdue, the user may be subjected to legal matters.",
    submit: "Submit hiram request", sending: "Sending...",
    errLogin: "Please log in / create an account first.", errTool: "Tool ID is required.", errDays: "Borrow days must be 1 to 30.", errUse: "Please enter what you'll use the tool for.", errHandoff: "Please add a handoff note (place/time or delivery details).", errDeliveryPlan: "Please choose a delivery plan.", errStart: "Start date must be YYYY-MM-DD.", errDue: "Return due date could not be computed.", errAgree: "Please agree to the borrowing agreement before submitting.",
    sent: "Hiram request sent", netErr: "Network error. Check API and try again.",
  },
  tagalog: {
    eyebrow: "Hiram request", title: "Humiram nang malinaw ang usapan", subtitle: "Mabilis na form: gaano katagal, para saan, at kailan ibabalik. One-tap agreement para patas.",
    needAcct: "Kailangan ng account", needAcctHint: "Mag-log in o gumawa ng account (alias/nickname) para makahiram.", goAcct: "Pumunta sa Account",
    borrowingAs: "Humihiram bilang", owner: "May-ari", areaNotSet: "walang lugar na nakalagay", diffArea: "Iba ang lugar ninyo. Pag-usapan muna ang ligtas na public meetup/return plan bago humiram.",
    ownerNoArea: "Walang lugar ang may-ari. I-confirm ang meetup/return details bago humiram.",
    toolId: "Tool ID", toolLocked: "Naka-lock ang item na ito mula sa listing. Hindi mababago ang Tool ID.", toolMissing: "Buksan ang item sa home feed at i-tap ang Hiramin para makapag-start ng request.", pickFromFeed: "Tingnan ang mga item", start: "Start date (YYYY-MM-DD)", days: "Gaano katagal? (araw)", use: "Para saan mo gagamitin?", usePh: "hal. Pagkabit ng shelf sa bahay",
    dueTitle: "Due date ng pagbabalik", dueInvalid: "Ilagay ang tamang start date + araw", rule: "Rule: late return = -5 trust score/araw (max -50).", handoffResult: "Pag-abot",
    agreeTitle: "Sumasang-ayon ako sa HiramBayan Borrowing Agreement",
    agreeText: "Gagamitin ko ito para sa nakalagay na dahilan, iingatan, at ibabalik sa o bago ang due date. Ang late na pagbabalik o maling paggamit ay puwedeng magbawas ng trust score at maitala. Kapag hindi naibalik o overdue ang item, puwedeng may legal na hakbang ang user.",
    submit: "Ipadala ang hiram request", sending: "Ipinapadala...",
    errLogin: "Mag-log in o gumawa muna ng account.", errTool: "Kailangan ang Tool ID.", errDays: "Ang araw ng hiram ay 1 hanggang 30.", errUse: "Ilagay kung para saan mo gagamitin ang item.", errHandoff: "Ilagay ang handoff note (lugar/oras o delivery details).", errDeliveryPlan: "Pumili ng delivery plan.", errStart: "Ang start date ay dapat YYYY-MM-DD.", errDue: "Hindi ma-compute ang return due date.", errAgree: "Sumang-ayon muna sa borrowing agreement bago magpadala.",
    sent: "Naipadala ang hiram request", netErr: "Network error. Check ang API at subukan ulit.",
  },
  bisaya: {
    eyebrow: "Hulam request", title: "Mag-hulam nga klaro ang sabot", subtitle: "Dali nga form: pila ka adlaw, para asa, ug kanus-a ibalik. One-tap agreement para patas.",
    needAcct: "Kinahanglan og account", needAcctHint: "Mag-log in o maghimo og account (alias/nickname) para makahulam.", goAcct: "Adto sa Account",
    borrowingAs: "Nag-hulam isip", owner: "Tag-iya", areaNotSet: "walay lugar", diffArea: "Lahi ang lugar ninyo. Mag-sabot una sa luwas nga public meetup/return plan bago mag-hulam.",
    ownerNoArea: "Walay lugar ang tag-iya. I-confirm ang meetup/return details bago mag-hulam.",
    toolId: "Tool ID", toolLocked: "Naka-lock ni nga item gikan sa listing. Di mabag-o ang Tool ID.", toolMissing: "Ablihi ang item sa home feed ug i-tap ang Hulam para makasugod og request.", pickFromFeed: "Tan-awa ang mga item", start: "Start date (YYYY-MM-DD)", days: "Pila ka adlaw?", use: "Para asa nimo gamiton?", usePh: "hal. Pagtaod og shelf sa balay",
    dueTitle: "Due date sa pagbalik", dueInvalid: "Ibutang ang sakto nga start date + adlaw", rule: "Rule: late return = -5 trust score/adlaw (max -50).", handoffResult: "Pag-abot",
    agreeTitle: "Mosugot ko sa HiramBayan Borrowing Agreement",
    agreeText: "Gamiton nako ni para sa giingon nga rason, atimanon, ug ibalik sa o sa dili pa ang due date. Ang ulahi nga pagbalik o sayop nga paggamit puwedeng makapakuha sa trust score ug ma-record. Kung dili mabalik o overdue ang item, puwedeng makahimo og legal nga lakang ang user.",
    submit: "Ipadala ang hulam request", sending: "Gipadala...",
    errLogin: "Mag-log in o maghimo muna og account.", errTool: "Kinahanglan ang Tool ID.", errDays: "Ang adlaw sa hulam kay 1 hangtod 30.", errUse: "Isulat kung para asa nimo gamiton ang item.", errHandoff: "Ibutang ang handoff note (lugar/oras o delivery details).", errDeliveryPlan: "Pili og delivery plan.", errStart: "Ang start date dapat YYYY-MM-DD.", errDue: "Di ma-compute ang return due date.", errAgree: "Mosugot muna sa borrowing agreement bago magpadala.",
    sent: "Napadala ang hulam request", netErr: "Network error. Check ang API ug sulayi utro.",
  },
  ilocano: {
    eyebrow: "Bulod request", title: "Agbulod nga klaro ti usapan", subtitle: "Napardas a form: kaano katagal, para sadin, ken kaano ti panagsubli. One-tap agreement para patas.",
    needAcct: "Kailangan ti account", needAcctHint: "Mag-log in wenno ag-gawa ti account (alias/nickname) tapno makagbulod.", goAcct: "Mapan iti Account",
    borrowingAs: "Agbulbulod kas", owner: "Owner", areaNotSet: "awan lugar a nakasurat", diffArea: "Dadduma ti lugar yo. Agkasundua pay ti natalged a public meetup/return plan bago agbulod.",
    ownerNoArea: "Awan lugar ti owner. I-confirm ti meetup/return details bago agbulod.",
    toolId: "Tool ID", toolLocked: "Naka-lock daytoy nga item manipud listing. Saan a mabalbaliwan ti Tool ID.", toolMissing: "Lukat ti item iti home feed ket i-tap ti Bulod tapno mangrugi ti request.", pickFromFeed: "Kitaen dagiti item", start: "Start date (YYYY-MM-DD)", days: "Kaano katagal? (aldaw)", use: "Para sadin ti gamitem?", usePh: "hal. Panag-kabit ti shelf iti balay",
    dueTitle: "Due date ti panagsubli", dueInvalid: "Ilagay ti tamang start date + aldaw", rule: "Rule: late return = -5 trust score/aldaw (max -50).", handoffResult: "Handoff",
    agreeTitle: "Umayon ako iti HiramBayan Borrowing Agreement",
    agreeText: "Gamitek ti item para iti nakasurat a rason, salaknibak, ken isubliko iti o sakbay ti due date. Ti late a panagsubli wenno wrong a panaggamit ket mabalin a mangbawas ti trust score ken ma-record. No saan a maisubli wenno overdue, mabalin a maipasango ti user iti legal a bagay.",
    submit: "Ipatulod ti bulod request", sending: "Ipatpatulod...",
    errLogin: "Mag-log in / ag-gawa muna ti account.", errTool: "Kailangan ti Tool ID.", errDays: "Ti aldaw ti bulod ket 1 agingga 30.", errUse: "Ilagay no para sadin ti gamitem.", errHandoff: "Ilagay ti handoff note (lugar/oras wenno delivery details).", errDeliveryPlan: "Pumili ti delivery plan.", errStart: "Ti start date ket dapat YYYY-MM-DD.", errDue: "Saan a ma-compute ti return due date.", errAgree: "Umayon muna ti borrowing agreement bago ipatulod.",
    sent: "Naipatulod ti bulod request", netErr: "Network error. Check ti API ken subukan ulit.",
  },
  english: {
    eyebrow: "Hiram request", title: "Borrow with clear terms", subtitle: "Quick form: how long, what for, return date. One-tap agreement keeps it fair.",
    needAcct: "Account needed", needAcctHint: "Log in or create an account (alias/nickname) to borrow.", goAcct: "Go to Account",
    borrowingAs: "Borrowing as", owner: "Owner", areaNotSet: "area not set", diffArea: "Different area from yours. Agree on a safe public meetup/return plan before borrowing.",
    ownerNoArea: "Owner area not set. Confirm meetup/return details before borrowing.",
    toolId: "Tool ID", toolLocked: "This item is locked from the listing. The Tool ID can't be changed.", toolMissing: "Open an item from the home feed and tap Borrow to start a request.", pickFromFeed: "Browse items", start: "Start date (YYYY-MM-DD)", days: "How long? (days)", use: "What will you use it for?", usePh: "e.g. Installing a shelf at home",
    dueTitle: "Return due date", dueInvalid: "Enter valid start date + days", rule: "Rule: late return = -5 trust score/day (max -50).", handoffResult: "Handoff",
    agreeTitle: "I agree to the HiramBayan Borrowing Agreement",
    agreeText: "I will use it for the stated purpose, care for it, and return it on or before the due date. Late return or misuse may deduct trust score and be recorded. If the item is not returned or is overdue, the user may be subjected to legal matters.",
    submit: "Submit borrow request", sending: "Sending...",
    errLogin: "Please log in / create an account first.", errTool: "Tool ID is required.", errDays: "Borrow days must be 1 to 30.", errUse: "Please enter what you'll use the tool for.", errHandoff: "Please add a handoff note (place/time or delivery details).", errDeliveryPlan: "Please choose a delivery plan.", errStart: "Start date must be YYYY-MM-DD.", errDue: "Return due date could not be computed.", errAgree: "Please agree to the borrowing agreement before submitting.",
    sent: "Borrow request sent", netErr: "Network error. Check API and try again.",
  },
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
  const router = useRouter();
  const { ref: scrollRef, show: showTop, onScroll: onScrollTop, scrollToTop } = useScrollToTop();
  const params = useLocalSearchParams<{ toolId?: string }>();
  const lockedToolId = typeof params.toolId === "string" ? params.toolId.trim() : "";
  const [lang] = useState<Lang>(() => readSavedLang());
  const t = COPY[lang];
  const handoffCopy = HANDOFF_COPY[lang];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const [startDate, setStartDate] = useState(toIsoDateInput(tomorrow));
  const [borrowDays, setBorrowDays] = useState("3");
  const [intendedUse, setIntendedUse] = useState("");
  const [handoffMethod, setHandoffMethod] = useState<HandoffMethod>("MEETUP");
  const [deliveryPlan, setDeliveryPlan] = useState<DeliveryPlan | null>(null);
  const [handoffNote, setHandoffNote] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [toolInfo, setToolInfo] = useState<{ title?: string; owner?: { name?: string; area?: string | null } } | null>(null);

  useEffect(() => {
    const id = lockedToolId;
    let alive = true;
    void (async () => {
      await Promise.resolve();
      if (!alive) return;
      if (!id) { setToolInfo(null); return; }
      try {
        const res = await fetch(`${API_BASE_URL}/tools/${encodeURIComponent(id)}`);
        const data = (await res.json()) as { tool?: { title?: string; owner?: { name?: string; area?: string | null } } };
        if (alive) setToolInfo(res.ok ? (data.tool ?? null) : null);
      } catch { if (alive) setToolInfo(null); }
    })();
    return () => { alive = false; };
  }, [lockedToolId]);

  const daysNum = Number.parseInt(borrowDays, 10);
  const returnDue = useMemo(() => {
    if (!Number.isFinite(daysNum) || daysNum < 1) return null;
    return addDays(startDate, daysNum);
  }, [startDate, daysNum]);

  function chooseHandoffMethod(method: HandoffMethod) {
    if (method !== "DELIVERY") setDeliveryPlan(null);
    setHandoffMethod(method);
  }

  async function submit() {
    setResult(null);
    if (!auth) return setResult(t.errLogin);
    if (!lockedToolId) return setResult(t.errTool);
    if (!Number.isFinite(daysNum) || daysNum < 1 || daysNum > 30) return setResult(t.errDays);
    if (intendedUse.trim().length < 3) return setResult(t.errUse);
    const cleanHandoffNote = handoffNote.trim();
    if (cleanHandoffNote.length < 3) return setResult(t.errHandoff);
    if (handoffMethod === "DELIVERY" && !deliveryPlan) return setResult(t.errDeliveryPlan);
    const start = addDays(startDate, 0);
    if (!start) return setResult(t.errStart);
    if (!returnDue) return setResult(t.errDue);
    if (!agreed) return setResult(t.errAgree);

    setSubmitting(true);
    try {
      const res = await authFetch("/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toolId: lockedToolId,
          startDate: start.toISOString(),
          borrowDays: daysNum,
          intendedUse: intendedUse.trim(),
          handoffMethod,
          ...(handoffMethod === "DELIVERY" && deliveryPlan ? { deliveryPlan } : {}),
          handoffNote: cleanHandoffNote,
          agreementAccepted: true,
          agreementVersion: "v1",
          language: lang,
        }),
      });
      const data = (await res.json()) as BookingResponse;
      if (!res.ok || !data.booking) {
        setResult(`Error: ${data.error?.message ?? data.error?.code ?? "Request failed"}`);
        return;
      }
      const due = new Date(data.booking.returnDueAt).toISOString().slice(0, 10);
      router.replace({
        pathname: "/borrow-success",
        params: {
          id: data.booking.id,
          status: data.booking.status,
          due,
          item: toolInfo?.title ?? "",
          handoff: handoffCopy.options[handoffMethod].label,
          ...(handoffMethod === "DELIVERY" && deliveryPlan ? { deliveryPlan: handoffCopy.deliveryPlans[deliveryPlan] } : {}),
        },
      });
    } catch {
      setResult(t.netErr);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView ref={scrollRef} onScroll={onScrollTop} scrollEventThrottle={16} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.hero}>
          <Text style={styles.eyebrow}>{t.eyebrow}</Text>
          <Text style={styles.title}>{t.title}</Text>
          <Text style={styles.subtitle}>{t.subtitle}</Text>
        </View>

        {!auth ? (
          <View style={styles.card}>
            <Text style={styles.label}>{t.needAcct}</Text>
            <Text style={styles.hint}>{t.needAcctHint}</Text>
            <Link href="/account" asChild><HoverPressable style={styles.button}><Text style={styles.buttonText}>{t.goAcct}</Text></HoverPressable></Link>
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.hint}>{t.borrowingAs}: {auth.user.name} (Trust: <TrustScoreText score={auth.user.trustScore ?? 100} />)</Text>
            {toolInfo ? (
              <View style={styles.noteBox}>
                <Text style={styles.noteTitle}>{toolInfo.title ?? "Item"}</Text>
                <Text style={styles.noteText}>{t.owner}: {toolInfo.owner?.name ?? "Neighbor"}{toolInfo.owner?.area ? ` • ${toolInfo.owner.area}` : ` • ${t.areaNotSet}`}</Text>
                {auth?.user?.area && toolInfo.owner?.area && auth.user.area.trim().toLowerCase() !== toolInfo.owner.area.trim().toLowerCase() ? (
                  <Text style={styles.warnText}>{t.diffArea}</Text>
                ) : null}
                {!toolInfo.owner?.area ? <Text style={styles.warnText}>{t.ownerNoArea}</Text> : null}
              </View>
            ) : null}
            <Text style={styles.label}>{t.toolId}</Text>
            {lockedToolId ? (
              <>
                <View style={styles.readonlyBox}>
                  <Text style={styles.readonlyValue} selectable>{lockedToolId}</Text>
                </View>
                <Text style={styles.hint}>{t.toolLocked}</Text>
              </>
            ) : (
              <View style={styles.noteBox}>
                <Text style={styles.noteText}>{t.toolMissing}</Text>
                <Link href="/" asChild><HoverPressable style={styles.pickBtn}><Text style={styles.pickBtnText}>{t.pickFromFeed}</Text></HoverPressable></Link>
              </View>
            )}
            <Text style={styles.label}>{t.start}</Text>
            <TextInput style={styles.input} value={startDate} onChangeText={setStartDate} placeholder="2026-12-22" autoCapitalize="none" />
            <Text style={styles.label}>{t.days}</Text>
            <TextInput style={styles.input} value={borrowDays} onChangeText={setBorrowDays} placeholder="3" keyboardType="number-pad" />
            <Text style={styles.label}>{t.use}</Text>
            <TextInput style={[styles.input, styles.multiline]} value={intendedUse} onChangeText={setIntendedUse} placeholder={t.usePh} multiline />

            <Text style={styles.label}>{handoffCopy.title}</Text>
            <View style={styles.handoffRow}>
              {HANDOFF_METHODS.map((method) => (
                <HoverPressable
                  key={method}
                  onPress={() => chooseHandoffMethod(method)}
                  style={[styles.handoffChip, handoffMethod === method && styles.handoffChipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: handoffMethod === method }}
                >
                  <Text style={[styles.handoffChipText, handoffMethod === method && styles.handoffChipTextActive]}>{handoffCopy.options[method].label}</Text>
                </HoverPressable>
              ))}
            </View>
            <Text style={styles.hint}>{handoffCopy.options[handoffMethod].hint}</Text>
            {handoffMethod === "DELIVERY" ? (
              <>
                <Text style={styles.label}>{handoffCopy.deliveryPlanLabel}</Text>
                <View style={styles.handoffRow}>
                  {DELIVERY_PLANS.map((plan) => (
                    <HoverPressable
                      key={plan}
                      onPress={() => setDeliveryPlan(plan)}
                      style={[styles.quickChip, deliveryPlan === plan && styles.quickChipActive]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: deliveryPlan === plan }}
                    >
                      <Text style={[styles.quickChipText, deliveryPlan === plan && styles.quickChipTextActive]}>{handoffCopy.deliveryPlans[plan]}</Text>
                    </HoverPressable>
                  ))}
                </View>
                <View style={styles.deliveryBox}>
                  <Text style={styles.noteTitle}>{toolInfo?.title ?? "Item"}</Text>
                  <Text style={styles.noteText}>
                    {handoffCopy.deliveryFrom}: {toolInfo?.owner?.name ?? "Owner"}{toolInfo?.owner?.area ? ` · ${toolInfo.owner.area}` : ` · ${t.areaNotSet}`}
                  </Text>
                  <Text style={styles.noteText}>{handoffCopy.deliveryAskFor}: {toolInfo?.owner?.name ?? "the owner"}</Text>
                  <Text style={styles.deliveryHelp}>
                    {deliveryPlan ? handoffCopy.deliveryHelp[deliveryPlan] : handoffCopy.deliveryPrompt}
                  </Text>
                  <Text style={styles.hint}>{handoffCopy.deliveryMessageHint}</Text>
                </View>
              </>
            ) : null}
            <Text style={styles.label}>{handoffCopy.noteLabel}</Text>
            <TextInput style={styles.input} value={handoffNote} onChangeText={setHandoffNote} placeholder={handoffCopy.notePh[handoffMethod]} maxLength={200} />

            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>{t.dueTitle}</Text>
              <Text style={styles.summaryValue}>{returnDue ? returnDue.toISOString().slice(0, 10) : t.dueInvalid}</Text>
              <Text style={styles.summaryHint}>{t.rule}</Text>
            </View>

            <HoverPressable style={styles.agreeRow} onPress={() => setAgreed((v) => !v)}>
              <View style={[styles.checkbox, agreed && styles.checkboxChecked]}><Text style={styles.checkboxMark}>{agreed ? "✓" : ""}</Text></View>
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.agreeTitle}>{t.agreeTitle}</Text>
                <Text style={styles.agreeText}>{t.agreeText}</Text>
              </View>
            </HoverPressable>

            <HoverPressable style={[styles.button, (submitting || !agreed) && styles.buttonDisabled]} onPress={() => void submit()} disabled={submitting}>
              <Text style={styles.buttonText}>{submitting ? t.sending : t.submit}</Text>
            </HoverPressable>
            {result ? <Text style={styles.result}>{result}</Text> : null}
          </View>
        )}
        <Text style={styles.footerHint}>API: {API_BASE_URL}</Text>
      </ScrollView>
      <ScrollTopButton visible={showTop} onPress={scrollToTop} />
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
  readonlyBox: { borderWidth: 1, borderColor: "#E6D6B8", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#F4EBDD" },
  readonlyValue: { fontSize: 13, color: "#5A4A3A", fontWeight: "700" },
  pickBtn: { alignSelf: "flex-start", backgroundColor: "#F2B94B", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginTop: 2 },
  pickBtnText: { color: "#3D2A10", fontWeight: "800", fontSize: 12 },
  handoffRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  handoffChip: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 999, backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#E6D6B8" },
  handoffChipActive: { backgroundColor: "#1E5B3F", borderColor: "#1E5B3F" },
  handoffChipText: { color: "#5B3A1A", fontWeight: "700", fontSize: 12 },
  handoffChipTextActive: { color: "#FFFDF7" },
  quickChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: "#FFF9EF", borderWidth: 1, borderColor: "#E6D6B8", maxWidth: "100%" },
  quickChipActive: { backgroundColor: "#E7F2EA", borderColor: "#1E5B3F" },
  quickChipText: { color: "#5B3A1A", fontWeight: "600", fontSize: 12, lineHeight: 17 },
  quickChipTextActive: { color: "#1E5B3F", fontWeight: "800" },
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
  deliveryBox: { backgroundColor: "#F4F8F4", borderWidth: 1, borderColor: "#CFE3D6", borderRadius: 12, padding: 12, gap: 4 },
  deliveryHelp: { fontSize: 12, color: "#2D3A2F", lineHeight: 18, fontWeight: "700" },
  noteTitle: { fontSize: 14, fontWeight: "800", color: "#2D241C" },
  noteText: { fontSize: 12, color: "#5A4A3A" },
  warnText: { fontSize: 12, color: "#A14A1A", lineHeight: 18, fontWeight: "700" },
  footerHint: { fontSize: 11, color: "#8A7A6A", textAlign: "center" },
});
